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
  Spinner,
  useToast,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  TableContainer,
  AlertDialog,
  AlertDialogBody,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogContent,
  AlertDialogOverlay,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalFooter,
  ModalBody,
  ModalCloseButton,
  FormControl,
  FormLabel,
  Input,
  useDisclosure,
} from "@chakra-ui/react";
import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import api from "../api/client";

const STAGE_LABELS = { regular: "Regular Play", semifinals: "Semifinals", finals: "Finals" };
const STAGE_COLORS = { regular: "blue", semifinals: "purple", finals: "orange" };

function StageProgressionPanel({ tournament, standings, onAdvanced }) {
  const toast = useToast();
  const [advancing, setAdvancing] = useState(false);
  const { isOpen, onOpen, onClose } = useDisclosure();
  const cancelRef = useRef();

  if (!tournament || tournament.stage === "finals") return null;
  const hasScores = standings.some((s) => s.rounds_played > 0);
  if (!hasScores) return null;

  const isRegular = tournament.stage === "regular";
  const count = isRegular ? tournament.qualifier_count : tournament.finalist_count;
  const nextStage = isRegular ? "Semifinals" : "Finals";
  const qualifiers = standings.slice(0, count);

  const advance = async () => {
    setAdvancing(true);
    try {
      const res = await api.post(`/tournaments/${tournament.id}/advance-stage`);
      toast({
        title: `Advanced to ${nextStage}!`,
        description: `${res.data.qualifiers} players qualify. A new session has been created.`,
        status: "success",
        duration: 4000,
      });
      onClose();
      onAdvanced?.();
    } catch (err) {
      toast({ title: err.response?.data?.error || "Could not advance stage", status: "error" });
    } finally {
      setAdvancing(false);
    }
  };

  return (
    <>
      <Box bg="white" border="1px solid" borderColor="brand.goldLight" borderRadius="xl" p={6} boxShadow="sm">
        <Flex justify="space-between" align="center" mb={4}>
          <VStack align="start" spacing={0}>
            <Heading size="sm" color="brand.burgundy" fontFamily="heading">
              Stage Advancement
            </Heading>
            <Text fontSize="sm" color="gray.500">
              Top {count} players advance to {nextStage}
            </Text>
          </VStack>
          <Button
            size="sm"
            bg="brand.burgundy"
            color="white"
            _hover={{ bg: "brand.burgundyDark" }}
            onClick={onOpen}
          >
            Advance to {nextStage} →
          </Button>
        </Flex>
        <SimpleGrid columns={{ base: 2, md: 4 }} spacing={2}>
          {qualifiers.map((s, i) => (
            <Box key={s.player_id} bg="brand.cream" borderRadius="lg" p={3} border="1px solid" borderColor="brand.goldLight">
              <Text fontSize="xs" color="gray.500">#{i + 1}</Text>
              <Text fontSize="sm" fontWeight="semibold" color="brand.charcoal" noOfLines={1}>{s.name}</Text>
              <Text fontSize="sm" fontWeight="bold" color="brand.burgundy">{s.total_score} pts</Text>
            </Box>
          ))}
        </SimpleGrid>
      </Box>

      <AlertDialog isOpen={isOpen} leastDestructiveRef={cancelRef} onClose={onClose}>
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader color="brand.burgundy" fontFamily="heading">
              Advance to {nextStage}?
            </AlertDialogHeader>
            <AlertDialogBody>
              This will create a {nextStage} session with the top {count} players and move the tournament to the {nextStage.toLowerCase()} stage. Regular play scores are preserved.
            </AlertDialogBody>
            <AlertDialogFooter>
              <Button ref={cancelRef} onClick={onClose}>Cancel</Button>
              <Button bg="brand.burgundy" color="white" _hover={{ bg: "brand.burgundyDark" }}
                onClick={advance} isLoading={advancing} ml={3}>
                Advance to {nextStage}
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </>
  );
}

function SessionCard({ session, tournamentId, onClick }) {
  const stageColor = STAGE_COLORS[session.stage] || "blue";
  return (
    <Box
      bg="white"
      border="1px solid"
      borderColor="brand.goldLight"
      borderRadius="xl"
      p={5}
      boxShadow="sm"
      cursor="pointer"
      _hover={{ borderColor: "brand.burgundy", boxShadow: "md" }}
      onClick={onClick}
      transition="all 0.15s"
    >
      <Flex justify="space-between" align="start" mb={2}>
        <VStack align="start" spacing={0}>
          <Heading size="sm" color="brand.burgundy" fontFamily="heading">
            {session.name}
          </Heading>
          <Text fontSize="xs" color="gray.500">
            {new Date(session.date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
          </Text>
        </VStack>
        <VStack align="end" spacing={1}>
          <Badge colorScheme={stageColor} fontSize="xs">{STAGE_LABELS[session.stage]}</Badge>
          <Badge
            bg={session.status === "completed" ? "green.100" : session.status === "active" ? "yellow.100" : "gray.100"}
            color={session.status === "completed" ? "green.700" : session.status === "active" ? "yellow.700" : "gray.600"}
            fontSize="xs"
          >
            {session.status}
          </Badge>
        </VStack>
      </Flex>
      <HStack spacing={4} fontSize="xs" color="gray.500">
        <Text>{session.player_count} attending</Text>
        <Text>{session.round_count} round{session.round_count !== 1 ? "s" : ""}</Text>
      </HStack>
    </Box>
  );
}

export default function TournamentDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();

  const [tournament, setTournament] = useState(null);
  const [players, setPlayers] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [standings, setStandings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [creatingSession, setCreatingSession] = useState(false);

  const { isOpen: isResetOpen, onOpen: onResetOpen, onClose: onResetClose } = useDisclosure();
  const { isOpen: isDeleteOpen, onOpen: onDeleteOpen, onClose: onDeleteClose } = useDisclosure();
  const { isOpen: isEditOpen, onOpen: onEditOpen, onClose: onEditClose } = useDisclosure();
  const { isOpen: isNewSessionOpen, onOpen: onNewSessionOpen, onClose: onNewSessionClose } = useDisclosure();
  const cancelResetRef = useRef();
  const cancelDeleteRef = useRef();

  const [editFields, setEditFields] = useState({ name: "", date: "", location: "" });
  const [newSession, setNewSession] = useState({ name: "", date: new Date().toISOString().slice(0, 10) });

  const load = () => {
    return Promise.all([
      api.get(`/tournaments/${id}`),
      api.get(`/tournaments/${id}/players`),
      api.get(`/tournaments/${id}/sessions`),
      api.get(`/tournaments/${id}/standings`),
    ])
      .then(([tRes, pRes, sRes, stRes]) => {
        setTournament(tRes.data);
        setPlayers(pRes.data || []);
        setSessions(sRes.data || []);
        setStandings(stRes.data || []);
      })
      .catch(() => toast({ title: "Could not load tournament", status: "error" }))
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [id]);

  const openEdit = () => {
    setEditFields({
      name: tournament?.name ?? "",
      date: tournament?.date?.slice(0, 10) ?? "",
      location: tournament?.location ?? "",
    });
    onEditOpen();
  };

  const saveTournament = async () => {
    setSaving(true);
    try {
      await api.patch(`/tournaments/${id}`, editFields);
      onEditClose();
      await load();
      toast({ title: "Tournament updated!", status: "success", duration: 2000 });
    } catch {
      toast({ title: "Could not save changes", status: "error" });
    } finally {
      setSaving(false);
    }
  };

  const deleteTournament = async () => {
    setDeleting(true);
    try {
      await api.delete(`/tournaments/${id}`);
      navigate("/tournaments");
    } catch {
      toast({ title: "Could not delete tournament", status: "error" });
      setDeleting(false);
    }
  };

  const resetTournament = async () => {
    setResetting(true);
    try {
      await api.delete(`/tournaments/${id}/reset`);
      onResetClose();
      await load();
      toast({ title: "Tournament reset", status: "success", duration: 2000 });
    } catch {
      toast({ title: "Could not reset tournament", status: "error" });
    } finally {
      setResetting(false);
    }
  };

  const openNewSession = () => {
    const sessionNum = sessions.length + 1;
    setNewSession({
      name: `Night ${sessionNum}`,
      date: new Date().toISOString().slice(0, 10),
    });
    onNewSessionOpen();
  };

  const createSession = async () => {
    if (!newSession.name.trim() || !newSession.date) return;
    setCreatingSession(true);
    try {
      const res = await api.post(`/tournaments/${id}/sessions`, {
        name: newSession.name,
        date: newSession.date,
        stage: tournament?.stage || "regular",
      });
      onNewSessionClose();
      await load();
      navigate(`/tournaments/${id}/sessions/${res.data.id}`);
    } catch {
      toast({ title: "Could not create session", status: "error" });
    } finally {
      setCreatingSession(false);
    }
  };

  if (loading)
    return (
      <Flex justify="center" pt={20}>
        <Spinner size="xl" color="brand.burgundy" />
      </Flex>
    );

  return (
    <Container maxW="6xl" py={10}>
      <VStack spacing={8} align="stretch">
        {/* Header */}
        <Flex direction={{ base: "column", md: "row" }} justify="space-between" align="start" gap={4}>
          <VStack align="start" spacing={1}>
            <Heading size={{ base: "lg", md: "xl" }} color="brand.burgundy" fontFamily="heading">
              {tournament?.name}
            </Heading>
            <VStack align="start" spacing={0} fontSize="sm" color="gray.500">
              <Text>
                {new Date(tournament?.date).toLocaleDateString("en-US", {
                  weekday: "long", year: "numeric", month: "long", day: "numeric",
                })}
              </Text>
              {tournament?.location && <Text>{tournament.location}</Text>}
            </VStack>
            <HStack spacing={2} mt={1} wrap="wrap">
              <Badge colorScheme="purple">{players.length} players</Badge>
              <Badge colorScheme={STAGE_COLORS[tournament?.stage] || "blue"}>
                {STAGE_LABELS[tournament?.stage] || "Regular Play"}
              </Badge>
              <Badge colorScheme="orange">{tournament?.round_minutes} min/round</Badge>
              <Badge colorScheme="gray">{sessions.length} session{sessions.length !== 1 ? "s" : ""}</Badge>
            </HStack>
          </VStack>
          <Flex wrap="wrap" gap={2} flexShrink={0}>
            <Button variant="outline" size="sm" onClick={() => navigate(`/tournaments/${id}/players`)}>
              Manage Players
            </Button>
            <Button variant="outline" size="sm" onClick={openEdit}>Edit</Button>
            <Button variant="outline" size="sm" colorScheme="red" onClick={onDeleteOpen}>Delete</Button>
            {sessions.length > 0 && (
              <Button variant="outline" size="sm" colorScheme="red" onClick={onResetOpen}>
                Start Over
              </Button>
            )}
          </Flex>
        </Flex>

        {/* Stage Progression */}
        <StageProgressionPanel
          tournament={tournament}
          standings={standings}
          onAdvanced={load}
        />

        {/* Overall Standings */}
        {standings.some((s) => s.rounds_played > 0) && (
          <Box bg="white" border="1px solid" borderColor="brand.goldLight" borderRadius="xl" p={6} boxShadow="sm">
            <Heading size="md" color="brand.burgundy" fontFamily="heading" mb={4}>
              Overall Standings
            </Heading>
            <TableContainer>
              <Table size="sm">
                <Thead>
                  <Tr>
                    <Th color="brand.burgundy" w="10">Rank</Th>
                    <Th color="brand.burgundy">Player</Th>
                    <Th color="brand.burgundy" isNumeric>Total Score</Th>
                    <Th color="brand.burgundy" isNumeric>Rounds</Th>
                  </Tr>
                </Thead>
                <Tbody>
                  {standings.map((s, i) => (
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

        {/* Sessions */}
        <VStack align="stretch" spacing={4}>
          <Flex justify="space-between" align="center">
            <Heading size="md" color="brand.burgundy" fontFamily="heading">
              Play Nights
            </Heading>
            <Button
              size="sm"
              bg="brand.buttercup"
              color="brand.charcoal"
              fontWeight="bold"
              _hover={{ bg: "brand.buttercupLight" }}
              onClick={openNewSession}
              isDisabled={players.length < 4}
            >
              + Add Play Night
            </Button>
          </Flex>

          {sessions.length === 0 ? (
            <Box
              textAlign="center"
              py={16}
              border="2px dashed"
              borderColor="brand.goldLight"
              borderRadius="xl"
            >
              <Text fontSize="3xl" mb={4}>🀄</Text>
              <Heading size="md" color="brand.burgundy" fontFamily="heading" mb={2}>
                No play nights yet
              </Heading>
              <Text color="gray.500" mb={6} maxW="sm" mx="auto">
                Each night you play is a separate session. Add your first play night to get started.
              </Text>
              {players.length >= 4 ? (
                <Button
                  size="lg"
                  bg="brand.buttercup"
                  color="brand.charcoal"
                  fontWeight="bold"
                  _hover={{ bg: "brand.buttercupLight" }}
                  onClick={openNewSession}
                >
                  Add First Play Night
                </Button>
              ) : (
                <Button onClick={() => navigate(`/tournaments/${id}/players`)}>
                  Add Players First →
                </Button>
              )}
            </Box>
          ) : (
            <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={4}>
              {sessions.map((s) => (
                <SessionCard
                  key={s.id}
                  session={s}
                  tournamentId={id}
                  onClick={() => navigate(`/tournaments/${id}/sessions/${s.id}`)}
                />
              ))}
            </SimpleGrid>
          )}
        </VStack>
      </VStack>

      {/* New Session Modal */}
      <Modal isOpen={isNewSessionOpen} onClose={onNewSessionClose}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader color="brand.burgundy" fontFamily="heading">New Play Night</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <VStack spacing={4}>
              <FormControl isRequired>
                <FormLabel fontSize="sm">Session Name</FormLabel>
                <Input
                  value={newSession.name}
                  onChange={(e) => setNewSession((s) => ({ ...s, name: e.target.value }))}
                  placeholder="e.g. Night 1, October Session"
                  focusBorderColor="brand.burgundy"
                />
              </FormControl>
              <FormControl isRequired>
                <FormLabel fontSize="sm">Date</FormLabel>
                <Input
                  type="date"
                  value={newSession.date}
                  onChange={(e) => setNewSession((s) => ({ ...s, date: e.target.value }))}
                  focusBorderColor="brand.burgundy"
                />
              </FormControl>
            </VStack>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={onNewSessionClose}>Cancel</Button>
            <Button isLoading={creatingSession} onClick={createSession}>Create & Open</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Edit modal */}
      <Modal isOpen={isEditOpen} onClose={onEditClose}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader color="brand.burgundy" fontFamily="heading">Edit Tournament</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <VStack spacing={4}>
              <FormControl>
                <FormLabel fontSize="sm">Name</FormLabel>
                <Input value={editFields.name} onChange={(e) => setEditFields((f) => ({ ...f, name: e.target.value }))} />
              </FormControl>
              <FormControl>
                <FormLabel fontSize="sm">Date</FormLabel>
                <Input type="date" value={editFields.date} onChange={(e) => setEditFields((f) => ({ ...f, date: e.target.value }))} />
              </FormControl>
              <FormControl>
                <FormLabel fontSize="sm">Location</FormLabel>
                <Input value={editFields.location} onChange={(e) => setEditFields((f) => ({ ...f, location: e.target.value }))} />
              </FormControl>
            </VStack>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={onEditClose}>Cancel</Button>
            <Button isLoading={saving} onClick={saveTournament}>Save</Button>
          </ModalFooter>
        </ModalContent>
      </Modal>

      {/* Delete confirmation */}
      <AlertDialog isOpen={isDeleteOpen} leastDestructiveRef={cancelDeleteRef} onClose={onDeleteClose}>
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader fontSize="lg" fontWeight="bold" color="brand.burgundy" fontFamily="heading">
              Delete Tournament?
            </AlertDialogHeader>
            <AlertDialogBody>
              This will permanently delete <strong>{tournament?.name}</strong> and all its players, sessions, and scores. This cannot be undone.
            </AlertDialogBody>
            <AlertDialogFooter>
              <Button ref={cancelDeleteRef} onClick={onDeleteClose}>Cancel</Button>
              <Button colorScheme="red" onClick={deleteTournament} isLoading={deleting} ml={3}>
                Yes, Delete
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>

      <AlertDialog isOpen={isResetOpen} leastDestructiveRef={cancelResetRef} onClose={onResetClose}>
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader fontSize="lg" fontWeight="bold" color="brand.burgundy" fontFamily="heading">
              Start Over?
            </AlertDialogHeader>
            <AlertDialogBody>
              This will delete all sessions, rounds, and scores. Players will stay. Stage resets to Regular Play.
            </AlertDialogBody>
            <AlertDialogFooter>
              <Button ref={cancelResetRef} onClick={onResetClose}>Cancel</Button>
              <Button colorScheme="red" onClick={resetTournament} isLoading={resetting} ml={3}>
                Yes, Start Over
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </Container>
  );
}
