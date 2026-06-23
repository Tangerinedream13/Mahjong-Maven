import {
  Box,
  Container,
  Heading,
  Text,
  VStack,
  HStack,
  SimpleGrid,
  Badge,
  Flex,
  Accordion,
  AccordionItem,
  AccordionButton,
  AccordionPanel,
  AccordionIcon,
  Table,
  Thead,
  Tbody,
  Tr,
  Th,
  Td,
  TableContainer,
  Alert,
  AlertIcon,
  AlertDescription,
} from "@chakra-ui/react";

// 2025 NMJL card — verify hands against your physical card.
// Notation: F=Flower, B=Bam, C=Crak, D=Dot, N/E/W/S=Wind, G=Green Dragon, R=Red Dragon, W0=White Dragon
// [C] = Closed hand (no jokers allowed)
const CARD = [
  {
    id: "2025",
    label: "2025",
    color: "red",
    description: "Hands using the numbers 2, 0, 2, 5",
    hands: [
      { notation: "FF 2222 0000 2222 5555", points: 75, closed: false, note: "0 = White Dragon" },
      { notation: "FF 222 000 222 555", points: 50, closed: false, note: "0 = White Dragon" },
      { notation: "20 20 25 25 (2 suits)", points: 25, closed: false },
      { notation: "2025 2025 (same suit)", points: 30, closed: true },
      { notation: "FF 2222 5555 2222", points: 45, closed: false },
      { notation: "202 525 (any 2 suits)", points: 25, closed: false },
    ],
  },
  {
    id: "consecutive",
    label: "Consecutive Run",
    color: "orange",
    description: "Three or more consecutive numbers",
    hands: [
      { notation: "FF 123 456 789 (same suit)", points: 35, closed: false },
      { notation: "FF 111 222 333 (same suit)", points: 30, closed: false },
      { notation: "123 123 123 (3 suits)", points: 25, closed: false },
      { notation: "FF 1111 2222 3333", points: 45, closed: false },
      { notation: "FF 123 456 789 DD", points: 35, closed: false },
      { notation: "1111 2222 3333 4444", points: 55, closed: false },
      { notation: "FF 1234 5678 9 (same suit) [C]", points: 35, closed: true },
    ],
  },
  {
    id: "13579",
    label: "13579",
    color: "yellow",
    description: "Odd number hands",
    hands: [
      { notation: "FF 1111 3333 5555", points: 40, closed: false },
      { notation: "FF 1111 3333 9999", points: 40, closed: false },
      { notation: "FF 3333 5555 7777", points: 40, closed: false },
      { notation: "FF 1111 5555 9999", points: 40, closed: false },
      { notation: "13 57 9 13 57 9 (2 suits) [C]", points: 25, closed: true },
      { notation: "FF 1133 5577 99", points: 30, closed: false },
      { notation: "1111 3333 5555 7777", points: 55, closed: false },
    ],
  },
  {
    id: "2468",
    label: "2468",
    color: "green",
    description: "Even number hands",
    hands: [
      { notation: "FF 2222 4444 6666", points: 40, closed: false },
      { notation: "FF 2222 6666 8888", points: 40, closed: false },
      { notation: "FF 4444 6666 8888", points: 40, closed: false },
      { notation: "FF 2222 4444 8888", points: 40, closed: false },
      { notation: "24 68 24 68 (2 suits) [C]", points: 25, closed: true },
      { notation: "FF 2244 6688", points: 30, closed: false },
      { notation: "2222 4444 6666 8888", points: 55, closed: false },
    ],
  },
  {
    id: "winds-dragons",
    label: "Winds & Dragons",
    color: "blue",
    description: "Hands using wind tiles (N E W S) and dragons (G R W0)",
    hands: [
      { notation: "NEWS NEWS GGGG", points: 30, closed: false },
      { notation: "NEWS NEWS RRRR", points: 30, closed: false },
      { notation: "NNNN EEEE WWWW SSSS", points: 55, closed: false },
      { notation: "FF NNNN EEEE WWWW", points: 45, closed: false },
      { notation: "FF NEWS GGGG RRRR", points: 35, closed: false },
      { notation: "GGGG RRRR W0W0W0W0", points: 50, closed: false },
      { notation: "NEWS GGGG NEWS [C]", points: 30, closed: true },
      { notation: "FF NNNN NEWS SSSS [C]", points: 35, closed: true },
    ],
  },
  {
    id: "369",
    label: "369",
    color: "purple",
    description: "Multiples of three: 3, 6, 9",
    hands: [
      { notation: "FF 3333 6666 9999", points: 40, closed: false },
      { notation: "FF 3333 3333 6666", points: 40, closed: false },
      { notation: "FF 3333 6666 6666", points: 40, closed: false },
      { notation: "36 96 36 96 (2 suits) [C]", points: 25, closed: true },
      { notation: "FF 3399 6699", points: 30, closed: false },
      { notation: "3333 6666 9999 (any suit)", points: 35, closed: false },
      { notation: "3333 3333 6666 9999", points: 55, closed: false },
    ],
  },
  {
    id: "like-numbers",
    label: "Any Like Numbers",
    color: "teal",
    description: "Same number in multiple suits",
    hands: [
      { notation: "FF 1111 1111 1111", points: 50, closed: false },
      { notation: "FF NNNN 1111 1111", points: 40, closed: false },
      { notation: "111 111 111 (B C D)", points: 25, closed: false },
      { notation: "1111 1111 (2 suits) + pair", points: 25, closed: false },
      { notation: "FF 2222 2222 2222", points: 50, closed: false },
      { notation: "FF 5555 5555 DD", points: 35, closed: false },
      { notation: "9999 9999 9999 (all suits) [C]", points: 50, closed: true },
    ],
  },
  {
    id: "quints",
    label: "Quints",
    color: "pink",
    description: "Five of a kind — requires jokers",
    hands: [
      { notation: "11111 22222 (same suit)", points: 50, closed: false },
      { notation: "FF 11111 GGGGG", points: 55, closed: false },
      { notation: "11111 11111 (2 suits)", points: 65, closed: false },
      { notation: "FF NNNNN EEEEE", points: 55, closed: false },
      { notation: "GGGGG RRRRR W0W0W0W0W0", points: 75, closed: false },
      { notation: "11111 GGGGG (same suit)", points: 50, closed: false },
    ],
  },
  {
    id: "addition",
    label: "Addition",
    color: "cyan",
    description: "Two groups whose values add up to form a pattern",
    hands: [
      { notation: "111 222 333 (B+C=D) [C]", points: 25, closed: true },
      { notation: "FF 1111 2222 3333 (sums) [C]", points: 35, closed: true },
      { notation: "12 34 56 78 9 (same suit) [C]", points: 30, closed: true },
      { notation: "FF 1+2=3 suits repeated", points: 30, closed: false },
      { notation: "1111 3333 4444 (1+3=4) [C]", points: 35, closed: true },
      { notation: "2222 3333 5555 (2+3=5) [C]", points: 35, closed: true },
    ],
  },
  {
    id: "subtraction",
    label: "Subtraction",
    color: "gray",
    description: "Groups whose values subtract to form a pattern",
    hands: [
      { notation: "9999 5555 4444 (9-5=4) [C]", points: 35, closed: true },
      { notation: "7777 3333 4444 (7-3=4) [C]", points: 35, closed: true },
      { notation: "8888 2222 6666 (8-2=6) [C]", points: 35, closed: true },
      { notation: "FF 9-5=4 pattern any suit", points: 30, closed: false },
      { notation: "9-1=8 pattern (same suit) [C]", points: 30, closed: true },
    ],
  },
];

export default function CardReferencePage() {
  return (
    <Container maxW="4xl" py={10}>
      <VStack spacing={6} align="stretch">
        <VStack align="start" spacing={1}>
          <Heading size="xl" color="brand.burgundy" fontFamily="heading">
            2025 NMJL Card Reference
          </Heading>
          <Text color="gray.500">
            National Mah Jongg League · American Mahjong
          </Text>
        </VStack>

        <Alert status="warning" borderRadius="lg">
          <AlertIcon />
          <AlertDescription fontSize="sm">
            These hands are approximate. Always verify notation and point values against your physical 2025 NMJL card. Jokers may substitute for any non-flower tile unless the hand is marked <strong>[C]</strong> (Closed).
          </AlertDescription>
        </Alert>

        <Box
          bg="brand.burgundy"
          color="white"
          borderRadius="xl"
          p={4}
          fontSize="sm"
        >
          <Heading size="xs" color="brand.buttercup" fontFamily="heading" mb={2}>
            Tile Key
          </Heading>
          <SimpleGrid columns={{ base: 2, md: 3 }} gap={2} fontSize="xs">
            {[
              ["F", "Flower"],
              ["B", "Bamboo (Bam)"],
              ["C", "Characters (Crak)"],
              ["D", "Circles (Dot)"],
              ["N E W S", "Wind tiles"],
              ["G", "Green Dragon (發)"],
              ["R", "Red Dragon (中)"],
              ["W0", "White Dragon / Soap (白)"],
              ["[C]", "Closed — no jokers"],
            ].map(([key, desc]) => (
              <HStack key={key} spacing={2}>
                <Badge bg="brand.gold" color="brand.charcoal" fontFamily="mono" flexShrink={0}>{key}</Badge>
                <Text opacity={0.9}>{desc}</Text>
              </HStack>
            ))}
          </SimpleGrid>
        </Box>

        <Accordion allowMultiple defaultIndex={[0]}>
          {CARD.map((cat) => (
            <AccordionItem
              key={cat.id}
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
                <Flex flex={1} align="center" gap={3}>
                  <Heading size="sm" fontFamily="heading">{cat.label}</Heading>
                  <Text fontSize="xs" opacity={0.8}>{cat.description}</Text>
                </Flex>
                <AccordionIcon ml={4} />
              </AccordionButton>
              <AccordionPanel bg="white" p={0}>
                <TableContainer>
                  <Table size="sm">
                    <Thead bg="brand.cream">
                      <Tr>
                        <Th color="brand.burgundy">Hand</Th>
                        <Th color="brand.burgundy" isNumeric>Points</Th>
                        <Th color="brand.burgundy" w="24">Type</Th>
                      </Tr>
                    </Thead>
                    <Tbody>
                      {cat.hands.map((hand, i) => (
                        <Tr key={i} _hover={{ bg: "brand.cream" }}>
                          <Td>
                            <VStack align="start" spacing={0}>
                              <Text fontFamily="mono" fontSize="sm" fontWeight="medium">
                                {hand.notation}
                              </Text>
                              {hand.note && (
                                <Text fontSize="xs" color="gray.400">{hand.note}</Text>
                              )}
                            </VStack>
                          </Td>
                          <Td isNumeric fontWeight="bold" color="brand.burgundy">
                            {hand.points}
                          </Td>
                          <Td>
                            {hand.closed ? (
                              <Badge colorScheme="red" fontSize="xs">Closed</Badge>
                            ) : (
                              <Badge colorScheme="green" fontSize="xs">Open</Badge>
                            )}
                          </Td>
                        </Tr>
                      ))}
                    </Tbody>
                  </Table>
                </TableContainer>
              </AccordionPanel>
            </AccordionItem>
          ))}
        </Accordion>

        <Box bg="brand.cream" borderRadius="xl" p={4} border="1px solid" borderColor="brand.goldLight">
          <Heading size="xs" color="brand.burgundy" fontFamily="heading" mb={2}>
            Scoring Reminder
          </Heading>
          <VStack align="start" spacing={1} fontSize="sm" color="gray.600">
            <Text>• Winner receives points equal to the hand value from each player at the table.</Text>
            <Text>• Self-picked (winning from the wall) doubles the hand value.</Text>
            <Text>• Jokers are wild and may substitute for any tile not marked Closed.</Text>
            <Text>• Flowers are never replaced or substituted.</Text>
            <Text>• A complete hand uses exactly 14 tiles.</Text>
          </VStack>
        </Box>
      </VStack>
    </Container>
  );
}

