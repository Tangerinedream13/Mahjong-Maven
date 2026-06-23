import {
  Box,
  Container,
  Heading,
  Text,
  Button,
  VStack,
  HStack,
  SimpleGrid,
  Badge,
  Flex,
  Divider,
  Spinner,
  useToast,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  TableContainer,
  Accordion,
  AccordionItem,
  AccordionButton,
  AccordionPanel,
  AccordionIcon,
  Checkbox,
  CheckboxGroup,
  Stack,
} from "@chakra-ui/react";
import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/client";

const STAGE_LABELS = { regular: "Regular Play", semifinals: "Semifinals", finals: "Finals" };
const STAGE_COLORS = { regular: "blue", semifinals: "purple", finals: "orange" };

function TableCard({ tableData, roundId, onScoreSaved }) {
  const toast = useToast();
  const [scores, setScores] = useState(
    Object.fromEntries(tableData.players.map((p) => [p.id, p.score ?? ""]))
  );
  const [saving, setSaving] = useState(false);

  const saveScores = async () => {
    setSaving(true);
    try {
      await api.post(`/rounds/${roundId}/scores`, {
        table_id: tableData.id,
        scores: Object.entries(scores).map(([player_id, score]) => ({
          player_id: Number(player_id),
          score: Number(score) || 0,
        })),
      });
      toast({ title: "Scores saved!", status: "success", duration: 2000 });
      onScoreSaved?.();
    } catch {
      toast({ title: "Could not save scores", status: "error" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box bg="white" border="1px solid" borderColor="brand.goldLight" borderRadius="xl" p={5} boxShadow="sm">
      <VStack align="stretch" spacing={3}>
        <Flex justify="space-between" align="center">
          <Heading size="sm" color="brand.burgundy" fontFamily="heading">
            Table {tableData.number}
          </Heading>
          <Badge bg="brand.gold" color="brand.charcoal" borderRadius="full" px={2}>
            {tableData.players.length} players
          </Badge>
        </Flex>
        <VStack align="stretch" spacing={2}>
          {tableData.players.map((p) => (
            <Flex key={p.id} align="center" justify="space-between" gap={3}>
              <Text fontSize="sm" flex={1} color="brand.charcoal">{p.name}</Text>
              <Box
                as="input"
                type="number"
                inputMode="numeric"
                placeholder="Score"
                value={scores[p.id]}
                onChange={(e) => setScores((prev) => ({ ...prev, [p.id]: e.target.value }))}
                w="90px"
                border="1px solid"
                borderColor="brand.goldLight"
                borderRadius="md"
                px={3}
                py={2}
                fontSize="md"
                textAlign="right"
                _focus={{ outline: "2px solid", outlineColor: "brand.burgundy" }}
              />
            </Flex>
          ))}
        </VStack>
        <Button size="sm" onClick={saveScores} isLoading={saving}>Save Scores</Button>
      </VStack>
    </Box>
  );
}

export default function SessionPage() {
  const { id: tournamentId, sid } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [session, setSession] = useState(null);
  const [allPlayers, setAllPlayers] = useState([]);
  const [attendees, setAttendees] = useState([]);
  const [rounds, setRounds] = useState([]);
  const [standings, setStandings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingAttendees, setSavingAttendees] = useState(false);
  const [generatingRound, setGeneratingRound] = useState(false);
  const [selectedPlayerIds, setSelectedPlayerIds] = useState([]);

  const load = async () => {
    try {
      const [sessRes, allRes, attendRes, roundsRes, standRes] = await Promise.all([
        api.get(`/sessions/${sid}`),
        api.get(`/tournaments/${tournamentId}/players`),
        api.get(`/sessions/${sid}/players`),
        api.get(`/sessions/${sid}/rounds`),
        api.get(`/tournaments/${tournamentId}/standings`),
      ]);
      setSession(sessRes.data);
      setAllPlayers(allRes.data || []);
      setAttendees(attendRes.data || []);
      setRounds(roundsRes.data || []);
      setStandings(standRes.data || []);
      setSelectedPlayerIds((attendRes.data || []).map((p) => String(p.id)));
    } catch {
      toast({ title: "Could not load session", status: "error" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [sid]);

  const saveAttendees = async () => {
    setSavingAttendees(true);
    try {
      await api.put(`/sessions/${sid}/players`, {
        player_ids: selectedPlayerIds.map(Number),
      });
      await load();
      toast({ title: "Attendance saved!", status: "success", duration: 2000 });
    } catch {
      toast({ title: "Could not save attendance", status: "error" });
    } finally {
      setSavingAttendees(false);
    }
  };

  const generateRound = async () => {
    setGeneratingRound(true);
    try {
      await api.post(`/sessions/${sid}/rounds/generate`);
      await load();
      toast({ title: "Round generated!", status: "success", duration: 2000 });
    } catch (err) {
      toast({ title: err.response?.data?.error || "Could not generate round", status: "error" });
    } finally {
      setGeneratingRound(false);
    }
  };

  if (loading)
    return (
      <Flex justify="center" pt={20}>
        <Spinner size="xl" color="brand.burgundy" />
      </Flex>
    );

  const attendingCount = selectedPlayerIds.length;
  const tablesCount = Math.floor(attendingCount / 4);
  const sitOuts = attendingCount - tablesCount * 4;
  const stageColor = STAGE_COLORS[session?.stage] || "blue";
  const canGenerate = attendees.length >= 4;

  return (
    <Container maxW="6xl" py={10}>
      <VStack spacing={8} align="stretch">
        {/* Breadcrumb */}
        <HStack spacing={2} fontSize="sm" color="gray.500">
          <Button variant="link" size="sm" color="brand.burgundy" onClick={() => navigate(`/tournaments/${tournamentId}`)}>
            ← Back to Tournament
          </Button>
        </HStack>

        {/* Header */}
        <Flex direction={{ base: "column", md: "row" }} justify="space-between" align="start" gap={4}>
          <VStack align="start" spacing={1}>
            <HStack>
              <Heading size={{ base: "lg", md: "xl" }} color="brand.burgundy" fontFamily="heading">
                {session?.name}
              </Heading>
              <Badge colorScheme={stageColor}>{STAGE_LABELS[session?.stage]}</Badge>
            </HStack>
            <Text fontSize="sm" color="gray.500">
              {session?.date && new Date(session.date).toLocaleDateString("en-US", {
                weekday: "long", year: "numeric", month: "long", day: "numeric",
              })}
            </Text>
            <HStack spacing={2} mt={1}>
              <Badge colorScheme="purple">{attendees.length} attending</Badge>
              <Badge colorScheme="blue">{rounds.length} round{rounds.length !== 1 ? "s" : ""}</Badge>
              <Badge
                bg={session?.status === "completed" ? "green.100" : session?.status === "active" ? "yellow.100" : "gray.100"}
                color={session?.status === "completed" ? "green.700" : session?.status === "active" ? "yellow.700" : "gray.600"}
              >
                {session?.status}
              </Badge>
            </HStack>
          </VStack>
          {canGenerate && (
            <Button
              size="md"
              bg="brand.buttercup"
              color="brand.charcoal"
              fontWeight="bold"
              _hover={{ bg: "brand.buttercupLight" }}
              isLoading={generatingRound}
              loadingText="Seating tables..."
              onClick={generateRound}
            >
              Generate Round {rounds.length + 1}
            </Button>
          )}
        </Flex>

        {/* Attendance */}
        <Box bg="white" border="1px solid" borderColor="brand.goldLight" borderRadius="xl" p={6} boxShadow="sm">
          <Flex justify="space-between" align="center" mb={4}>
            <VStack align="start" spacing={0}>
              <Heading size="sm" color="brand.burgundy" fontFamily="heading">
                Who's Playing Tonight?
              </Heading>
              <Text fontSize="xs" color="gray.500">
                {attendingCount} selected · {tablesCount} table{tablesCount !== 1 ? "s" : ""}
                {sitOuts > 0 ? ` · ${sitOuts} sit-out${sitOuts !== 1 ? "s" : ""}` : ""}
              </Text>
            </VStack>
            <Button size="sm" onClick={saveAttendees} isLoading={savingAttendees}>
              Save Attendance
            </Button>
          </Flex>
          {allPlayers.length === 0 ? (
            <Text fontSize="sm" color="gray.500">No players in this tournament yet.</Text>
          ) : (
            <CheckboxGroup
              value={selectedPlayerIds}
              onChange={(vals) => setSelectedPlayerIds(vals)}
            >
              <SimpleGrid columns={{ base: 2, md: 3, lg: 4 }} spacing={2}>
                {allPlayers.map((p) => (
                  <Checkbox
                    key={p.id}
                    value={String(p.id)}
                    colorScheme="red"
                    borderColor="brand.goldLight"
                  >
                    <Text fontSize="sm">{p.name}</Text>
                  </Checkbox>
                ))}
              </SimpleGrid>
            </CheckboxGroup>
          )}
          {attendingCount < 4 && attendingCount > 0 && (
            <Text fontSize="xs" color="red.500" mt={3}>
              Select at least 4 players to generate a round.
            </Text>
          )}
        </Box>

        {/* Session Standings */}
        {rounds.some((r) => r.completed) && (
          <Box bg="white" border="1px solid" borderColor="brand.goldLight" borderRadius="xl" p={6} boxShadow="sm">
            <Heading size="sm" color="brand.burgundy" fontFamily="heading" mb={4}>
              Tonight's Standings
            </Heading>
            <TableContainer>
              <Table size="sm">
                <Thead>
                  <Tr>
                    <Th color="brand.burgundy" w="10">Rank</Th>
                    <Th color="brand.burgundy">Player</Th>
                    <Th color="brand.burgundy" isNumeric>Score</Th>
                    <Th color="brand.burgundy" isNumeric>Rounds</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {standings
                    .filter((s) => attendees.some((a) => a.id === s.player_id))
                    .map((s, i) => (
                      <Tr key={s.player_id} bg={i === 0 ? "brand.buttercup" : i < 3 ? "brand.cream" : undefined}>
                        <Td fontWeight={i < 3 ? "bold" : "normal"}>
                          {i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : i + 1}
                        </Td>
                        <Td fontWeight={i < 3 ? "semibold" : "normal"}>{s.name}</Td>
                        <Td isNumeric fontWeight="bold">{s.total_score}</Td>
                        <Td isNumeric color="gray.500">{s.rounds_played}</Td>
                      </Tr>
                    ))}
                </Tbody>
              </Table>
            </TableContainer>
          </Box>
        )}

        {/* Rounds */}
        {rounds.length > 0 && (
          <VStack align="stretch" spacing={4}>
            <Heading size="md" color="brand.burgundy" fontFamily="heading">Rounds</Heading>
            <Accordion allowMultiple defaultIndex={[rounds.length - 1]}>
              {rounds.map((round) => (
                <AccordionItem
                  key={round.id}
                  border="1px solid"
                  borderColor="brand.goldLight"
                  borderRadius="xl"
                  mb={3}
                  overflow="hidden"
                >
                  <AccordionButton
                    bg="brand.burgundy"
                    color="white"
                    _hover={{ bg: "brand.burgundyDark" }}
                    px={6}
                    py={4}
                  >
                    <Flex flex={1} align="center" justify="space-between">
                      <Heading size="sm" fontFamily="heading">Round {round.number}</Heading>
                      <Badge
                        bg={round.completed ? "brand.gold" : "whiteAlpha.300"}
                        color={round.completed ? "brand.charcoal" : "white"}
                      >
                        {round.completed ? "Scores entered" : "In progress"}
                      </Badge>
                    </Flex>
                    <AccordionIcon ml={4} />
                  </AccordionButton>
                  <AccordionPanel bg="brand.cream" p={6}>
                    <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={4}>
                      {(round.tables || []).map((t) => (
                        <TableCard key={t.id} tableData={t} roundId={round.id} onScoreSaved={load} />
                      ))}
                    </SimpleGrid>
                  </AccordionPanel>
                </AccordionItem>
              ))}
            </Accordion>
          </VStack>
        )}

        {/* Empty state */}
        {rounds.length === 0 && canGenerate && (
          <Box textAlign="center" py={16} border="2px dashed" borderColor="brand.goldLight" borderRadius="xl">
            <Text fontSize="3xl" mb={4}>🀄</Text>
            <Heading size="md" color="brand.burgundy" fontFamily="heading" mb={2}>
              Ready to play!
            </Heading>
            <Text color="gray.500" mb={6}>
              {attendees.length} players attending. Generate Round 1 to seat the tables.
            </Text>
            <Button
              size="lg"
              bg="brand.buttercup"
              color="brand.charcoal"
              fontWeight="bold"
              _hover={{ bg: "brand.buttercupLight" }}
              isLoading={generatingRound}
              onClick={generateRound}
            >
              Generate Round 1
            </Button>
          </Box>
        )}

        {rounds.length === 0 && !canGenerate && (
          <Box textAlign="center" py={12} border="2px dashed" borderColor="brand.goldLight" borderRadius="xl">
            <Text fontSize="3xl" mb={3}>👥</Text>
            <Text color="gray.500">Mark at least 4 players as attending above, then save attendance to generate a round.</Text>
          </Box>
        )}
      </VStack>
    </Container>
  );
}
