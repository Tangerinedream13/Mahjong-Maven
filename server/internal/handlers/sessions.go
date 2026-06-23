package handlers

import (
	"math/rand"
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"github.com/mariabhaddon/mahjong-maven/server/internal/db"
	"github.com/mariabhaddon/mahjong-maven/server/internal/models"
)

func ListSessions(c *gin.Context) {
	tid, _ := strconv.Atoi(c.Param("id"))
	rows, err := db.DB.Query(`
		SELECT s.id, s.tournament_id, s.name, s.date, s.number, s.stage, s.status,
		       COUNT(DISTINCT r.id) AS round_count,
		       COUNT(DISTINCT sp.player_id) AS player_count
		FROM sessions s
		LEFT JOIN rounds r ON r.session_id = s.id
		LEFT JOIN session_players sp ON sp.session_id = s.id
		WHERE s.tournament_id = $1
		GROUP BY s.id
		ORDER BY s.number
	`, tid)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows.Close()
	var sessions []models.Session
	for rows.Next() {
		var s models.Session
		rows.Scan(&s.ID, &s.TournamentID, &s.Name, &s.Date, &s.Number, &s.Stage, &s.Status, &s.RoundCount, &s.PlayerCount)
		sessions = append(sessions, s)
	}
	if sessions == nil {
		sessions = []models.Session{}
	}
	c.JSON(http.StatusOK, sessions)
}

func CreateSession(c *gin.Context) {
	tid, _ := strconv.Atoi(c.Param("id"))
	var input struct {
		Name  string `json:"name" binding:"required"`
		Date  string `json:"date" binding:"required"`
		Stage string `json:"stage"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	if input.Stage == "" {
		input.Stage = "regular"
	}

	var nextNum int
	db.DB.QueryRow(`SELECT COALESCE(MAX(number), 0) + 1 FROM sessions WHERE tournament_id = $1`, tid).Scan(&nextNum)

	var s models.Session
	err := db.DB.QueryRow(`
		INSERT INTO sessions (tournament_id, name, date, number, stage)
		VALUES ($1, $2, $3, $4, $5)
		RETURNING id, tournament_id, name, date, number, stage, status
	`, tid, input.Name, input.Date, nextNum, input.Stage).
		Scan(&s.ID, &s.TournamentID, &s.Name, &s.Date, &s.Number, &s.Stage, &s.Status)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusCreated, s)
}

func GetSession(c *gin.Context) {
	sid, _ := strconv.Atoi(c.Param("sid"))
	var s models.Session
	err := db.DB.QueryRow(`
		SELECT s.id, s.tournament_id, s.name, s.date, s.number, s.stage, s.status,
		       COUNT(DISTINCT r.id), COUNT(DISTINCT sp.player_id)
		FROM sessions s
		LEFT JOIN rounds r ON r.session_id = s.id
		LEFT JOIN session_players sp ON sp.session_id = s.id
		WHERE s.id = $1
		GROUP BY s.id
	`, sid).Scan(&s.ID, &s.TournamentID, &s.Name, &s.Date, &s.Number, &s.Stage, &s.Status, &s.RoundCount, &s.PlayerCount)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "session not found"})
		return
	}
	c.JSON(http.StatusOK, s)
}

func UpdateSession(c *gin.Context) {
	sid, _ := strconv.Atoi(c.Param("sid"))
	var input struct {
		Name   string `json:"name"`
		Date   string `json:"date"`
		Status string `json:"status"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}
	var s models.Session
	err := db.DB.QueryRow(`
		UPDATE sessions SET
			name   = COALESCE(NULLIF($1,''), name),
			date   = COALESCE(NULLIF($2,'')::date, date),
			status = COALESCE(NULLIF($3,''), status)
		WHERE id = $4
		RETURNING id, tournament_id, name, date, number, stage, status
	`, input.Name, input.Date, input.Status, sid).
		Scan(&s.ID, &s.TournamentID, &s.Name, &s.Date, &s.Number, &s.Stage, &s.Status)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, s)
}

func DeleteSession(c *gin.Context) {
	sid, _ := strconv.Atoi(c.Param("sid"))
	_, err := db.DB.Exec(`DELETE FROM sessions WHERE id = $1`, sid)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"deleted": sid})
}

func GetSessionPlayers(c *gin.Context) {
	sid, _ := strconv.Atoi(c.Param("sid"))
	rows, err := db.DB.Query(`
		SELECT p.id, p.tournament_id, p.name
		FROM session_players sp
		JOIN players p ON p.id = sp.player_id
		WHERE sp.session_id = $1
		ORDER BY p.name
	`, sid)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows.Close()
	var ps []models.Player
	for rows.Next() {
		var p models.Player
		rows.Scan(&p.ID, &p.TournamentID, &p.Name)
		ps = append(ps, p)
	}
	if ps == nil {
		ps = []models.Player{}
	}
	c.JSON(http.StatusOK, ps)
}

func SetSessionPlayers(c *gin.Context) {
	sid, _ := strconv.Atoi(c.Param("sid"))
	var input struct {
		PlayerIDs []int `json:"player_ids"`
	}
	if err := c.ShouldBindJSON(&input); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	// Replace attendee list
	tx, err := db.DB.Begin()
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	if _, err = tx.Exec(`DELETE FROM session_players WHERE session_id = $1`, sid); err != nil {
		tx.Rollback()
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	for _, pid := range input.PlayerIDs {
		if _, err = tx.Exec(`INSERT INTO session_players (session_id, player_id) VALUES ($1,$2)`, sid, pid); err != nil {
			tx.Rollback()
			c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
			return
		}
	}
	if err = tx.Commit(); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	c.JSON(http.StatusOK, gin.H{"saved": len(input.PlayerIDs)})
}

func ListSessionRounds(c *gin.Context) {
	sid, _ := strconv.Atoi(c.Param("sid"))
	rows, err := db.DB.Query(`SELECT id, tournament_id, session_id, number, completed FROM rounds WHERE session_id=$1 ORDER BY number`, sid)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows.Close()

	var rounds []models.Round
	for rows.Next() {
		var r models.Round
		rows.Scan(&r.ID, &r.TournamentID, &r.SessionID, &r.Number, &r.Completed)

		tableRows, _ := db.DB.Query(`SELECT id, round_id, number FROM tables WHERE round_id=$1 ORDER BY number`, r.ID)
		for tableRows.Next() {
			var t models.Table
			tableRows.Scan(&t.ID, &t.RoundID, &t.Number)

			playerRows, _ := db.DB.Query(`
				SELECT p.id, p.tournament_id, p.name, s.score
				FROM table_players tp
				JOIN players p ON p.id = tp.player_id
				LEFT JOIN scores s ON s.player_id = p.id AND s.round_id = $1
				WHERE tp.table_id = $2
				ORDER BY p.name
			`, r.ID, t.ID)
			for playerRows.Next() {
				var p models.Player
				playerRows.Scan(&p.ID, &p.TournamentID, &p.Name, &p.Score)
				t.Players = append(t.Players, p)
			}
			playerRows.Close()
			r.Tables = append(r.Tables, t)
		}
		tableRows.Close()
		rounds = append(rounds, r)
	}
	if rounds == nil {
		rounds = []models.Round{}
	}
	c.JSON(http.StatusOK, rounds)
}

func GenerateSessionRound(c *gin.Context) {
	sid, _ := strconv.Atoi(c.Param("sid"))

	var sess struct {
		ID           int
		TournamentID int
	}
	err := db.DB.QueryRow(`SELECT id, tournament_id FROM sessions WHERE id=$1`, sid).
		Scan(&sess.ID, &sess.TournamentID)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "session not found"})
		return
	}

	// Use session attendees; fall back to all tournament players if none set
	rows, _ := db.DB.Query(`SELECT player_id FROM session_players WHERE session_id=$1`, sid)
	var playerIDs []int
	for rows.Next() {
		var pid int
		rows.Scan(&pid)
		playerIDs = append(playerIDs, pid)
	}
	rows.Close()

	if len(playerIDs) == 0 {
		rows, _ = db.DB.Query(`SELECT id FROM players WHERE tournament_id=$1 ORDER BY id`, sess.TournamentID)
		for rows.Next() {
			var id int
			rows.Scan(&id)
			playerIDs = append(playerIDs, id)
		}
		rows.Close()
	}

	if len(playerIDs) < 4 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "need at least 4 players"})
		return
	}

	rand.Shuffle(len(playerIDs), func(i, j int) { playerIDs[i], playerIDs[j] = playerIDs[j], playerIDs[i] })

	var roundCount int
	db.DB.QueryRow(`SELECT COUNT(*) FROM rounds WHERE session_id=$1`, sid).Scan(&roundCount)
	roundNumber := roundCount + 1

	var roundID int
	db.DB.QueryRow(`INSERT INTO rounds (tournament_id, session_id, number) VALUES ($1,$2,$3) RETURNING id`,
		sess.TournamentID, sid, roundNumber).Scan(&roundID)

	tableNum := 1
	for i := 0; i+3 < len(playerIDs); i += 4 {
		group := playerIDs[i : i+4]
		var tableID int
		db.DB.QueryRow(`INSERT INTO tables (round_id, number) VALUES ($1,$2) RETURNING id`, roundID, tableNum).Scan(&tableID)
		for _, pid := range group {
			db.DB.Exec(`INSERT INTO table_players (table_id, player_id) VALUES ($1,$2)`, tableID, pid)
		}
		tableNum++
	}

	db.DB.Exec(`UPDATE sessions SET status='active' WHERE id=$1`, sid)
	db.DB.Exec(`UPDATE tournaments SET status='active' WHERE id=$1`, sess.TournamentID)

	c.JSON(http.StatusCreated, gin.H{"round": roundNumber, "round_id": roundID})
}

func AdvanceStage(c *gin.Context) {
	tid, _ := strconv.Atoi(c.Param("id"))

	var t struct {
		Stage          string
		QualifierCount int
		FinalistCount  int
	}
	err := db.DB.QueryRow(`SELECT stage, qualifier_count, finalist_count FROM tournaments WHERE id=$1`, tid).
		Scan(&t.Stage, &t.QualifierCount, &t.FinalistCount)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "tournament not found"})
		return
	}

	var nextStage string
	var count int
	switch t.Stage {
	case "regular":
		nextStage = "semifinals"
		count = t.QualifierCount
	case "semifinals":
		nextStage = "finals"
		count = t.FinalistCount
	default:
		c.JSON(http.StatusBadRequest, gin.H{"error": "tournament is already in finals"})
		return
	}

	// Top N players from the current stage
	rows, err := db.DB.Query(`
		SELECT p.id
		FROM players p
		LEFT JOIN scores s ON s.player_id = p.id
		LEFT JOIN rounds r ON r.id = s.round_id
		LEFT JOIN sessions sess ON sess.id = r.session_id
		WHERE p.tournament_id = $1
		  AND COALESCE(sess.stage, 'regular') = $2
		GROUP BY p.id
		ORDER BY COALESCE(SUM(s.score), 0) DESC, p.name
		LIMIT $3
	`, tid, t.Stage, count)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}
	defer rows.Close()
	var qualifierIDs []int
	for rows.Next() {
		var pid int
		rows.Scan(&pid)
		qualifierIDs = append(qualifierIDs, pid)
	}

	if len(qualifierIDs) == 0 {
		c.JSON(http.StatusBadRequest, gin.H{"error": "no players with scores to advance"})
		return
	}

	var nextNum int
	db.DB.QueryRow(`SELECT COALESCE(MAX(number), 0) + 1 FROM sessions WHERE tournament_id=$1`, tid).Scan(&nextNum)

	stageLabel := map[string]string{"semifinals": "Semifinals", "finals": "Finals"}[nextStage]
	var sessionID int
	err = db.DB.QueryRow(`
		INSERT INTO sessions (tournament_id, name, date, number, stage)
		VALUES ($1, $2, NOW()::date, $3, $4)
		RETURNING id
	`, tid, stageLabel, nextNum, nextStage).Scan(&sessionID)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	for _, pid := range qualifierIDs {
		db.DB.Exec(`INSERT INTO session_players (session_id, player_id) VALUES ($1,$2)`, sessionID, pid)
	}

	db.DB.Exec(`UPDATE tournaments SET stage=$1 WHERE id=$2`, nextStage, tid)

	c.JSON(http.StatusOK, gin.H{
		"stage":      nextStage,
		"session_id": sessionID,
		"qualifiers": len(qualifierIDs),
	})
}
