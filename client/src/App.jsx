import { Routes, Route } from "react-router-dom";
import { Box } from "@chakra-ui/react";
import Navbar from "./components/Navbar";
import HomePage from "./pages/HomePage";
import TournamentsPage from "./pages/TournamentsPage";
import NewTournamentPage from "./pages/NewTournamentPage";
import TournamentDetailPage from "./pages/TournamentDetailPage";
import AddPlayersPage from "./pages/AddPlayersPage";
import SessionPage from "./pages/SessionPage";
import LeaderboardPage from "./pages/LeaderboardPage";
import CardReferencePage from "./pages/CardReferencePage";

export default function App() {
  return (
    <Box minH="100vh" bg="brand.cream">
      <Navbar />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/tournaments" element={<TournamentsPage />} />
        <Route path="/tournaments/new" element={<NewTournamentPage />} />
        <Route path="/tournaments/:id" element={<TournamentDetailPage />} />
        <Route path="/tournaments/:id/players" element={<AddPlayersPage />} />
        <Route path="/tournaments/:id/sessions/:sid" element={<SessionPage />} />
        <Route path="/leaderboard" element={<LeaderboardPage />} />
        <Route path="/card" element={<CardReferencePage />} />
      </Routes>
    </Box>
  );
}
