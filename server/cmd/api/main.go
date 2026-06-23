package main

import (
	"log"
	"os"

	"github.com/gin-gonic/gin"
	"github.com/joho/godotenv"
	"github.com/mariabhaddon/mahjong-maven/server/internal/db"
	"github.com/mariabhaddon/mahjong-maven/server/internal/handlers"
	"github.com/mariabhaddon/mahjong-maven/server/internal/middleware"
)

func main() {
	if err := godotenv.Load(); err != nil {
		log.Println("No .env file found, using environment variables")
	}

	db.Connect()
	db.Migrate()

	r := gin.Default()
	r.Use(middleware.CORS())

	api := r.Group("/api")
	{
		api.GET("/health", func(c *gin.Context) {
			c.JSON(200, gin.H{"message": "Mahjong Maven API is running!"})
		})

		// Tournaments
		api.GET("/tournaments", handlers.ListTournaments)
		api.POST("/tournaments", handlers.CreateTournament)
		api.GET("/tournaments/:id", handlers.GetTournament)
		api.PATCH("/tournaments/:id", handlers.UpdateTournament)
		api.DELETE("/tournaments/:id", handlers.DeleteTournament)
		api.DELETE("/tournaments/:id/reset", handlers.ResetTournament)
		api.POST("/tournaments/:id/advance-stage", handlers.AdvanceStage)

		// Players
		api.GET("/tournaments/:id/players", handlers.ListPlayers)
		api.POST("/tournaments/:id/players", handlers.AddPlayer)
		api.POST("/tournaments/:id/players/bulk", handlers.AddPlayersBulk)
		api.DELETE("/tournaments/:id/players/:pid", handlers.RemovePlayer)

		// Sessions
		api.GET("/tournaments/:id/sessions", handlers.ListSessions)
		api.POST("/tournaments/:id/sessions", handlers.CreateSession)
		api.GET("/sessions/:sid", handlers.GetSession)
		api.PATCH("/sessions/:sid", handlers.UpdateSession)
		api.DELETE("/sessions/:sid", handlers.DeleteSession)
		api.GET("/sessions/:sid/players", handlers.GetSessionPlayers)
		api.PUT("/sessions/:sid/players", handlers.SetSessionPlayers)
		api.GET("/sessions/:sid/rounds", handlers.ListSessionRounds)
		api.POST("/sessions/:sid/rounds/generate", handlers.GenerateSessionRound)

		// Rounds (legacy / direct tournament rounds)
		api.GET("/tournaments/:id/rounds", handlers.ListRounds)
		api.POST("/tournaments/:id/rounds/generate", handlers.GenerateRound)
		api.DELETE("/rounds/:rid", handlers.DeleteRound)

		// Scores
		api.POST("/rounds/:rid/scores", handlers.SaveScores)

		// Standings & Leaderboard
		api.GET("/tournaments/:id/standings", handlers.GetStandings)
		api.GET("/leaderboard", handlers.GetLeaderboard)
	}

	port := os.Getenv("PORT")
	if port == "" {
		port = "8080"
	}
	log.Printf("Starting Mahjong Maven API on :%s\n", port)
	r.Run(":" + port)
}
