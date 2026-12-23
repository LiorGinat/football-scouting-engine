import { useEffect, useRef, useState } from "react";
import {
  comparePlayers,
  fetchPlayerProfile,
  fetchScatterData,
  getLeagues,
  getSimilarPlayers,
  searchPlayers,
} from "./api/scoutingApi";
import {
  DEFAULT_FILTERS,
  POSITION_TABLE_COLUMNS,
  SCATTER_PRESETS,
  TABLE_METRIC_GROUPS,
} from "./constants/scouting";
import Header from "./components/Header";
import SearchBar from "./components/SearchBar";
import ErrorBanner from "./components/ErrorBanner";
import SearchResults from "./components/SearchResults";
import PlayerSummaryCard from "./components/PlayerSummaryCard";
import SimilarityFilters from "./components/SimilarityFilters";
import SimilarPlayersTable from "./components/SimilarPlayersTable";
import PlayerCompare from "./components/PlayerCompare";
import PlayerProfile from "./components/PlayerProfile";
import RadarChart from "./components/RadarChart";
import ScatterPlot from "./components/ScatterPlot";

const CUSTOM_COLUMNS_STORAGE_KEY = "scouting_custom_columns_v1";
const TABLE_COLUMNS_BY_KEY = new Map(
  TABLE_METRIC_GROUPS.flatMap((group) =>
    group.metrics.map((metric) => [
      metric.key,
      {
        key: metric.key,
        label: metric.label,
        description: metric.description,
        ...metric.format,
      },
    ])
  )
);
const TABLE_METRIC_KEYS = Array.from(TABLE_COLUMNS_BY_KEY.keys());
const SCATTER_METRICS = TABLE_METRIC_GROUPS.flatMap(
  (group) => group.metrics
);
const SCATTER_METRIC_LABELS = Object.fromEntries(
  SCATTER_METRICS.map((metric) => [metric.key, metric.label])
);
const SCATTER_METRIC_DESCRIPTIONS = Object.fromEntries(
  SCATTER_METRICS.map((metric) => [metric.key, metric.description])
);
const SCATTER_SELECT_CLASS =
  "rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 transition-colors focus:border-emerald-600 focus:outline-none focus:ring-1 focus:ring-emerald-600 dark:border-slate-700 dark:bg-slate-950 dark:text-white dark:focus:border-emerald-500 dark:focus:ring-emerald-500";
const SCATTER_LABEL_CLASS =
  "flex flex-col gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400";

function toPlayerRecord(player) {
  const playerName = player.player_name || player.name;
  return {
    ...player,
    player_name: playerName,
    primary_pos:
      player.primary_pos ||
      player.primary_position ||
      player.position?.split(",")[0]?.trim(),
    comp: player.comp || player.league,
    total_90s: player.total_90s ?? player.n90s,
  };
}

function handleAutocompleteKeyDown(
  event,
  {
    isOpen,
    suggestions,
    activeIndex,
    onActiveIndexChange,
    onSelect,
    onClose,
  }
) {
  if (event.key === "Escape") {
    onActiveIndexChange(-1);
    onClose();
    return;
  }

  if (!isOpen || suggestions.length === 0) {
    return;
  }

  if (event.key === "ArrowDown") {
    event.preventDefault();
    onActiveIndexChange((activeIndex + 1) % suggestions.length);
  } else if (event.key === "ArrowUp") {
    event.preventDefault();
    onActiveIndexChange(
      activeIndex <= 0 ? suggestions.length - 1 : activeIndex - 1
    );
  } else if (
    event.key === "Enter" &&
    activeIndex >= 0 &&
    activeIndex < suggestions.length
  ) {
    event.preventDefault();
    onSelect(suggestions[activeIndex]);
  }
}

function readStoredCustomColumns() {
  const storedColumns = localStorage.getItem(CUSTOM_COLUMNS_STORAGE_KEY);
  if (!storedColumns) {
    return null;
  }

  let parsedColumns;
  try {
    parsedColumns = JSON.parse(storedColumns);
  } catch (error) {
    if (error instanceof SyntaxError) {
      return null;
    }
    throw error;
  }

  if (
    !Array.isArray(parsedColumns) ||
    parsedColumns.length < 1 ||
    parsedColumns.length > 6 ||
    new Set(parsedColumns).size !== parsedColumns.length ||
    parsedColumns.some((key) => !TABLE_COLUMNS_BY_KEY.has(key))
  ) {
    return null;
  }

  return parsedColumns;
}

export default function App() {
  const [theme, setTheme] = useState(() => {
    const storedTheme = localStorage.getItem("theme");
    return storedTheme === "light" ? "light" : "dark";
  });
  const [activeTab, setActiveTab] = useState("similarity");
  const [scatterX, setScatterX] = useState("xg_p90");
  const [scatterY, setScatterY] = useState("gls_p90");
  const [scatterPosition, setScatterPosition] = useState("FW");
  const [scatterLeague, setScatterLeague] = useState("");
  const [scatterMin90s, setScatterMin90s] = useState("");
  const [scatterData, setScatterData] = useState(null);
  const [isLoadingScatter, setIsLoadingScatter] = useState(false);
  const [scatterError, setScatterError] = useState("");
  const [scatterRequestKey, setScatterRequestKey] = useState(0);
  const [activeScatterPoint, setActiveScatterPoint] = useState(null);
  const [scatterHighlightedPlayers, setScatterHighlightedPlayers] = useState([
    "",
    "",
  ]);
  const [scatterHighlightWasEdited, setScatterHighlightWasEdited] = useState([
    false,
    false,
  ]);
  const [
    scatterHighlightActiveIndexes,
    setScatterHighlightActiveIndexes,
  ] = useState([-1, -1]);
  const scatterHighlightOptionRefs = useRef([[], []]);
  const [
    scatterHighlightDropdownsOpen,
    setScatterHighlightDropdownsOpen,
  ] = useState([false, false]);
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [suggestions, setSuggestions] = useState([]);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [shouldSuggest, setShouldSuggest] = useState(false);
  const [searchActiveIndex, setSearchActiveIndex] = useState(-1);

  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [similarPlayers, setSimilarPlayers] = useState([]);
  const [appliedFilters, setAppliedFilters] = useState(null);
  const [isLoadingSimilar, setIsLoadingSimilar] = useState(false);
  const [customColumns, setCustomColumns] = useState(readStoredCustomColumns);
  const [isColumnsPopoverOpen, setIsColumnsPopoverOpen] = useState(false);

  const [maxAge, setMaxAge] = useState(DEFAULT_FILTERS.maxAge);
  const [positionFilter, setPositionFilter] = useState(
    DEFAULT_FILTERS.position
  );
  const [league, setLeague] = useState(DEFAULT_FILTERS.league);
  const [min90s, setMin90s] = useState(DEFAULT_FILTERS.min90s);
  const [limit, setLimit] = useState(DEFAULT_FILTERS.limit);
  const [leagues, setLeagues] = useState([]);
  const [isLoadingLeagues, setIsLoadingLeagues] = useState(true);

  const [errorMessage, setErrorMessage] = useState("");
  const [playerAQuery, setPlayerAQuery] = useState("");
  const [playerBQuery, setPlayerBQuery] = useState("");
  const [playerASuggestions, setPlayerASuggestions] = useState([]);
  const [playerBSuggestions, setPlayerBSuggestions] = useState([]);
  const [isSuggestingA, setIsSuggestingA] = useState(false);
  const [isSuggestingB, setIsSuggestingB] = useState(false);
  const [isDropdownOpenA, setIsDropdownOpenA] = useState(false);
  const [isDropdownOpenB, setIsDropdownOpenB] = useState(false);
  const [shouldSuggestA, setShouldSuggestA] = useState(false);
  const [shouldSuggestB, setShouldSuggestB] = useState(false);
  const [playerAActiveIndex, setPlayerAActiveIndex] = useState(-1);
  const [playerBActiveIndex, setPlayerBActiveIndex] = useState(-1);
  const [playerA, setPlayerA] = useState(null);
  const [playerB, setPlayerB] = useState(null);
  const [comparisonData, setComparisonData] = useState(null);
  const [isComparing, setIsComparing] = useState(false);
  const [compareError, setCompareError] = useState("");
  const [comparisonRequestKey, setComparisonRequestKey] = useState(0);
  const [profilePlayerId, setProfilePlayerId] = useState(null);
  const [profileData, setProfileData] = useState(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(false);
  const [profileError, setProfileError] = useState("");
  const [profileRequestKey, setProfileRequestKey] = useState(0);
  const [profileSearchQuery, setProfileSearchQuery] = useState("");
  const [profileSearchSuggestions, setProfileSearchSuggestions] = useState([]);
  const [isSuggestingProfile, setIsSuggestingProfile] = useState(false);
  const [isProfileSearchDropdownOpen, setIsProfileSearchDropdownOpen] =
    useState(false);
  const [shouldSuggestProfile, setShouldSuggestProfile] = useState(false);
  const [profileSearchError, setProfileSearchError] = useState("");
  const [profileSearchActiveIndex, setProfileSearchActiveIndex] = useState(-1);

  const targetPrimaryPosition = (
    selectedPlayer?.primary_pos ||
    selectedPlayer?.position ||
    "MF"
  )
    .split(",")[0]
    .trim()
    .toUpperCase();
  const defaultColumns =
    POSITION_TABLE_COLUMNS[targetPrimaryPosition] || POSITION_TABLE_COLUMNS.MF;
  const selectedColumnKeys =
    customColumns || defaultColumns.map((column) => column.key);
  const activeColumns = customColumns
    ? customColumns
        .map((key) => TABLE_COLUMNS_BY_KEY.get(key))
        .filter(Boolean)
    : defaultColumns;
  const effectiveScatterHighlightedPlayers = scatterHighlightedPlayers.map(
    (playerName, index) =>
      index === 0 && !scatterHighlightWasEdited[index] && !playerName
        ? selectedPlayer?.player_name || ""
        : playerName
  );
  const scatterHighlightQueries = effectiveScatterHighlightedPlayers.map(
    (playerName) => playerName.trim().toLowerCase()
  );
  const scatterHighlightSuggestions = scatterHighlightQueries.map((search) =>
    search
      ? (scatterData?.points || [])
          .filter(
            (point) =>
              point.name.toLowerCase().includes(search) ||
              point.squad.toLowerCase().includes(search)
          )
          .slice(0, 8)
      : []
  );

  useEffect(() => {
    scatterHighlightActiveIndexes.forEach((activeIndex, slot) => {
      if (activeIndex >= 0) {
        scatterHighlightOptionRefs.current[slot][activeIndex]?.scrollIntoView({
          block: "nearest",
        });
      }
    });
  }, [scatterHighlightActiveIndexes]);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", theme === "dark");
    localStorage.setItem("theme", theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem(
      CUSTOM_COLUMNS_STORAGE_KEY,
      JSON.stringify(customColumns)
    );
  }, [customColumns]);

  useEffect(() => {
    let isCurrentRequest = true;

    getLeagues()
      .then((data) => {
        if (isCurrentRequest) {
          setLeagues(data.leagues || []);
        }
      })
      .catch((error) => {
        if (isCurrentRequest) {
          setErrorMessage(error.message || "Failed to fetch leagues.");
        }
      })
      .finally(() => {
        if (isCurrentRequest) {
          setIsLoadingLeagues(false);
        }
      });

    return () => {
      isCurrentRequest = false;
    };
  }, []);

  useEffect(() => {
    if (activeTab !== "scatter") {
      return undefined;
    }

    let isCurrentRequest = true;

    fetchScatterData({
      x: scatterX,
      y: scatterY,
      position: scatterPosition,
      league: scatterLeague,
      min_90s: scatterMin90s === "" ? undefined : Number(scatterMin90s),
    })
      .then((data) => {
        if (isCurrentRequest) {
          setScatterData(data);
        }
      })
      .catch((error) => {
        if (isCurrentRequest) {
          setScatterData(null);
          setScatterError(error.message || "Failed to fetch scatter data.");
        }
      })
      .finally(() => {
        if (isCurrentRequest) {
          setIsLoadingScatter(false);
        }
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [
    activeTab,
    scatterLeague,
    scatterMin90s,
    scatterPosition,
    scatterRequestKey,
    scatterX,
    scatterY,
  ]);

  useEffect(() => {
    if (activeTab !== "profile" || profilePlayerId === null) {
      return undefined;
    }

    let isCurrentRequest = true;

    fetchPlayerProfile(profilePlayerId)
      .then((data) => {
        if (isCurrentRequest) {
          setProfileData(data);
          setProfileError("");
        }
      })
      .catch((error) => {
        if (isCurrentRequest) {
          setProfileData(null);
          setProfileError(error.message || "Failed to fetch player profile.");
        }
      })
      .finally(() => {
        if (isCurrentRequest) {
          setIsLoadingProfile(false);
        }
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [activeTab, profilePlayerId, profileRequestKey]);

  useEffect(() => {
    if (!activeScatterPoint) {
      return undefined;
    }

    function handlePointerDown(event) {
      const actionCard = document.querySelector("[data-scatter-action-card]");
      if (!actionCard || !actionCard.contains(event.target)) {
        setActiveScatterPoint(null);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setActiveScatterPoint(null);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [activeScatterPoint]);

  useEffect(() => {
    if (!isColumnsPopoverOpen) {
      return undefined;
    }

    function handlePointerDown(event) {
      const popover = document.querySelector("[data-columns-popover]");
      if (popover && !popover.contains(event.target)) {
        setIsColumnsPopoverOpen(false);
      }
    }

    function handleKeyDown(event) {
      if (event.key === "Escape") {
        setIsColumnsPopoverOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isColumnsPopoverOpen]);

  useEffect(() => {
    const trimmedQuery = query.trim();

    if (!shouldSuggest || trimmedQuery.length < 2) {
      return undefined;
    }

    let isCurrentRequest = true;

    const timeoutId = window.setTimeout(async () => {
      try {
        const data = await searchPlayers(trimmedQuery, 8);
        if (isCurrentRequest) {
          setSuggestions(data.results || []);
        }
      } catch (error) {
        if (isCurrentRequest) {
          setSuggestions([]);
          setErrorMessage(
            error.message || "Failed to fetch player suggestions."
          );
        }
      } finally {
        if (isCurrentRequest) {
          setIsSuggesting(false);
        }
      }
    }, 250);

    return () => {
      isCurrentRequest = false;
      window.clearTimeout(timeoutId);
    };
  }, [query, shouldSuggest]);

  useEffect(() => {
    const trimmedQuery = profileSearchQuery.trim();

    if (!shouldSuggestProfile || trimmedQuery.length < 2) {
      return undefined;
    }

    let isCurrentRequest = true;
    const timeoutId = window.setTimeout(async () => {
      try {
        const data = await searchPlayers(trimmedQuery, 8);
        if (isCurrentRequest) {
          setProfileSearchSuggestions(data.results || []);
        }
      } catch (error) {
        if (isCurrentRequest) {
          setProfileSearchSuggestions([]);
          setProfileSearchError(
            error.message || "Failed to fetch player suggestions."
          );
        }
      } finally {
        if (isCurrentRequest) {
          setIsSuggestingProfile(false);
        }
      }
    }, 250);

    return () => {
      isCurrentRequest = false;
      window.clearTimeout(timeoutId);
    };
  }, [profileSearchQuery, shouldSuggestProfile]);

  useEffect(() => {
    const trimmedQuery = playerAQuery.trim();
    if (!shouldSuggestA || trimmedQuery.length < 2) {
      return undefined;
    }

    let isCurrentRequest = true;
    const timeoutId = window.setTimeout(async () => {
      try {
        const data = await searchPlayers(trimmedQuery, 8);
        if (isCurrentRequest) {
          setPlayerASuggestions(data.results || []);
        }
      } catch (error) {
        if (isCurrentRequest) {
          setPlayerASuggestions([]);
          setCompareError(
            error.message || "Failed to fetch Player A suggestions."
          );
        }
      } finally {
        if (isCurrentRequest) {
          setIsSuggestingA(false);
        }
      }
    }, 250);

    return () => {
      isCurrentRequest = false;
      window.clearTimeout(timeoutId);
    };
  }, [playerAQuery, shouldSuggestA]);

  useEffect(() => {
    const trimmedQuery = playerBQuery.trim();
    if (!shouldSuggestB || trimmedQuery.length < 2) {
      return undefined;
    }

    let isCurrentRequest = true;
    const timeoutId = window.setTimeout(async () => {
      try {
        const data = await searchPlayers(trimmedQuery, 8);
        if (isCurrentRequest) {
          setPlayerBSuggestions(data.results || []);
        }
      } catch (error) {
        if (isCurrentRequest) {
          setPlayerBSuggestions([]);
          setCompareError(
            error.message || "Failed to fetch Player B suggestions."
          );
        }
      } finally {
        if (isCurrentRequest) {
          setIsSuggestingB(false);
        }
      }
    }, 250);

    return () => {
      isCurrentRequest = false;
      window.clearTimeout(timeoutId);
    };
  }, [playerBQuery, shouldSuggestB]);

  useEffect(() => {
    if (!playerA || !playerB) {
      return undefined;
    }

    let isCurrentRequest = true;
    comparePlayers(playerA.id, playerB.id)
      .then((data) => {
        if (isCurrentRequest) {
          setComparisonData(data);
          setCompareError("");
        }
      })
      .catch((error) => {
        if (isCurrentRequest) {
          setComparisonData(null);
          setCompareError(error.message || "Failed to compare players.");
        }
      })
      .finally(() => {
        if (isCurrentRequest) {
          setIsComparing(false);
        }
      });

    return () => {
      isCurrentRequest = false;
    };
  }, [playerA, playerB, comparisonRequestKey]);

  function handleToggleTheme() {
    setTheme((currentTheme) => (currentTheme === "dark" ? "light" : "dark"));
  }

  function closeMainSearchDropdown() {
    setIsDropdownOpen(false);
    setSearchActiveIndex(-1);
  }

  function handleMainSearchKeyDown(event) {
    handleAutocompleteKeyDown(event, {
      isOpen: isDropdownOpen && query.trim().length >= 2,
      suggestions,
      activeIndex: searchActiveIndex,
      onActiveIndexChange: setSearchActiveIndex,
      onSelect: handleSelectSuggestion,
      onClose: closeMainSearchDropdown,
    });
  }

  function closePlayerADropdown() {
    setIsDropdownOpenA(false);
    setPlayerAActiveIndex(-1);
  }

  function closePlayerBDropdown() {
    setIsDropdownOpenB(false);
    setPlayerBActiveIndex(-1);
  }

  function handlePlayerAKeyDown(event) {
    handleAutocompleteKeyDown(event, {
      isOpen: isDropdownOpenA && playerAQuery.trim().length >= 2,
      suggestions: playerASuggestions,
      activeIndex: playerAActiveIndex,
      onActiveIndexChange: setPlayerAActiveIndex,
      onSelect: handleSelectPlayerA,
      onClose: closePlayerADropdown,
    });
  }

  function handlePlayerBKeyDown(event) {
    handleAutocompleteKeyDown(event, {
      isOpen: isDropdownOpenB && playerBQuery.trim().length >= 2,
      suggestions: playerBSuggestions,
      activeIndex: playerBActiveIndex,
      onActiveIndexChange: setPlayerBActiveIndex,
      onSelect: handleSelectPlayerB,
      onClose: closePlayerBDropdown,
    });
  }

  function handleQueryChange(nextQuery) {
    setQuery(nextQuery);
    setSearchActiveIndex(-1);
    setShouldSuggest(true);
    setSuggestions([]);
    setIsSuggesting(nextQuery.trim().length >= 2);
    setIsDropdownOpen(nextQuery.trim().length >= 2);
    setErrorMessage("");
  }

  function handlePlayerAQueryChange(nextQuery) {
    setPlayerAQuery(nextQuery);
    setPlayerAActiveIndex(-1);
    setShouldSuggestA(true);
    setPlayerASuggestions([]);
    setIsSuggestingA(nextQuery.trim().length >= 2);
    setIsDropdownOpenA(nextQuery.trim().length >= 2);
    setPlayerA(null);
    setComparisonData(null);
    setIsComparing(false);
    setCompareError("");
  }

  function handlePlayerBQueryChange(nextQuery) {
    setPlayerBQuery(nextQuery);
    setPlayerBActiveIndex(-1);
    setShouldSuggestB(true);
    setPlayerBSuggestions([]);
    setIsSuggestingB(nextQuery.trim().length >= 2);
    setIsDropdownOpenB(nextQuery.trim().length >= 2);
    setPlayerB(null);
    setComparisonData(null);
    setIsComparing(false);
    setCompareError("");
  }

  function handleSelectPlayerA(player) {
    setPlayerA(player);
    setPlayerAQuery(player.player_name);
    setShouldSuggestA(false);
    setPlayerASuggestions([]);
    setIsSuggestingA(false);
    setIsDropdownOpenA(false);
    setPlayerAActiveIndex(-1);
    setComparisonData(null);
    setIsComparing(Boolean(playerB));
    setCompareError("");
  }

  function handleSelectPlayerB(player) {
    setPlayerB(player);
    setPlayerBQuery(player.player_name);
    setShouldSuggestB(false);
    setPlayerBSuggestions([]);
    setIsSuggestingB(false);
    setIsDropdownOpenB(false);
    setPlayerBActiveIndex(-1);
    setComparisonData(null);
    setIsComparing(Boolean(playerA));
    setCompareError("");
  }

  function handleSwapPlayers() {
    if (!playerA || !playerB || playerA.id === playerB.id) {
      return;
    }

    setPlayerA(playerB);
    setPlayerB(playerA);
    setPlayerAQuery(playerB.player_name);
    setPlayerBQuery(playerA.player_name);
    setShouldSuggestA(false);
    setShouldSuggestB(false);
    setPlayerASuggestions([]);
    setPlayerBSuggestions([]);
    setIsSuggestingA(false);
    setIsSuggestingB(false);
    setIsDropdownOpenA(false);
    setIsDropdownOpenB(false);
    setPlayerAActiveIndex(-1);
    setPlayerBActiveIndex(-1);
    setComparisonData(null);
    setIsComparing(true);
    setCompareError("");
  }

  function openComparison(nextPlayerA, nextPlayerB) {
    setPlayerA(nextPlayerA);
    setPlayerB(nextPlayerB);
    setPlayerAQuery(nextPlayerA?.player_name || "");
    setPlayerBQuery(nextPlayerB?.player_name || "");
    setShouldSuggestA(false);
    setShouldSuggestB(false);
    setPlayerASuggestions([]);
    setPlayerBSuggestions([]);
    setIsSuggestingA(false);
    setIsSuggestingB(false);
    setIsDropdownOpenA(false);
    setIsDropdownOpenB(false);
    setPlayerAActiveIndex(-1);
    setPlayerBActiveIndex(-1);
    setComparisonData(null);
    setIsComparing(Boolean(nextPlayerA && nextPlayerB));
    setCompareError("");
    setComparisonRequestKey((currentKey) => currentKey + 1);
    setActiveTab("compare");
  }

  function handleQuickCompare(candidatePlayer, useSelectedTarget = false) {
    if (!candidatePlayer) {
      return;
    }

    const candidate = toPlayerRecord(candidatePlayer);
    if (useSelectedTarget) {
      if (!selectedPlayer) {
        return;
      }
      openComparison(toPlayerRecord(selectedPlayer), candidate);
      return;
    }

    if (playerA) {
      openComparison(playerA, candidate);
    } else {
      openComparison(candidate, playerB);
    }
  }

  function handleCompareFromProfile(player) {
    const nextPlayerA = toPlayerRecord(player);
    const nextPlayerB =
      playerB?.id === nextPlayerA.id ? null : playerB;
    openComparison(nextPlayerA, nextPlayerB);
  }

  function handleFindSimilar(player) {
    const selected = toPlayerRecord(player);
    setQuery(selected.player_name);
    setActiveScatterPoint(null);
    setActiveTab("similarity");
    handleSelectPlayer(selected);
  }

  function handleProfileSearchQueryChange(nextQuery) {
    setProfileSearchQuery(nextQuery);
    setProfileSearchActiveIndex(-1);
    setShouldSuggestProfile(true);
    setProfileSearchSuggestions([]);
    setProfileSearchError("");
    setIsSuggestingProfile(nextQuery.trim().length >= 2);
    setIsProfileSearchDropdownOpen(nextQuery.trim().length >= 2);
  }

  function handleSelectProfileSuggestion(player) {
    setShouldSuggestProfile(false);
    setProfileSearchSuggestions([]);
    setIsSuggestingProfile(false);
    setIsProfileSearchDropdownOpen(false);
    setProfileSearchActiveIndex(-1);
    handleViewProfile(player);
  }

  function closeProfileSearchDropdown() {
    setIsProfileSearchDropdownOpen(false);
    setProfileSearchActiveIndex(-1);
  }

  function handleProfileSearchKeyDown(event) {
    handleAutocompleteKeyDown(event, {
      isOpen:
        isProfileSearchDropdownOpen && profileSearchQuery.trim().length >= 2,
      suggestions: profileSearchSuggestions,
      activeIndex: profileSearchActiveIndex,
      onActiveIndexChange: setProfileSearchActiveIndex,
      onSelect: handleSelectProfileSuggestion,
      onClose: closeProfileSearchDropdown,
    });
  }

  function handleViewProfile(player) {
    if (!player?.id) {
      return;
    }

    setProfileSearchQuery(player.player_name || player.name || "");
    setShouldSuggestProfile(false);
    setProfileSearchSuggestions([]);
    setIsSuggestingProfile(false);
    setIsProfileSearchDropdownOpen(false);
    setProfileSearchActiveIndex(-1);
    setProfileSearchError("");
    setProfilePlayerId(player.id);
    setProfileData(null);
    setProfileError("");
    setIsLoadingProfile(true);
    setProfileRequestKey((currentKey) => currentKey + 1);
    setActiveScatterPoint(null);
    setActiveTab("profile");
  }

  function closeScatterHighlightDropdown(index) {
    setScatterHighlightDropdownsOpen((current) =>
      current.map((isOpen, slotIndex) =>
        slotIndex === index ? false : isOpen
      )
    );
    setScatterHighlightActiveIndexes((current) =>
      current.map((activeIndex, slotIndex) =>
        slotIndex === index ? -1 : activeIndex
      )
    );
  }

  function handleSelectScatterHighlight(index, point) {
    setScatterHighlightedPlayers((current) =>
      current.map((name, slotIndex) =>
        slotIndex === index ? point.name : name
      )
    );
    setScatterHighlightWasEdited((current) =>
      current.map((edited, slotIndex) =>
        slotIndex === index ? true : edited
      )
    );
    closeScatterHighlightDropdown(index);
  }

  function handleScatterHighlightKeyDown(event, index) {
    handleAutocompleteKeyDown(event, {
      isOpen:
        scatterHighlightDropdownsOpen[index] &&
        scatterHighlightQueries[index].length > 0,
      suggestions: scatterHighlightSuggestions[index],
      activeIndex: scatterHighlightActiveIndexes[index],
      onActiveIndexChange: (activeIndex) =>
        setScatterHighlightActiveIndexes((current) =>
          current.map((value, slotIndex) =>
            slotIndex === index ? activeIndex : value
          )
        ),
      onSelect: (point) => handleSelectScatterHighlight(index, point),
      onClose: () => closeScatterHighlightDropdown(index),
    });
  }

  async function handleSearch(event) {
    event.preventDefault();
    setShouldSuggest(false);
    setIsDropdownOpen(false);
    setSearchActiveIndex(-1);
    setSuggestions([]);
    setIsSuggesting(false);
    const trimmed = query.trim();

    if (trimmed.length < 2) {
      setErrorMessage("Please enter at least 2 characters to search.");
      return;
    }

    setErrorMessage("");
    setIsSearching(true);
    setHasSearched(true);

    try {
      const data = await searchPlayers(trimmed, 10);
      const results = data.results || [];
      if (results.length === 1) {
        handleSelectPlayer(results[0]);
      } else {
        setSearchResults(results);
      }
    } catch (error) {
      setSearchResults([]);
      setErrorMessage(error.message || "Failed to search players.");
    } finally {
      setIsSearching(false);
    }
  }

  async function fetchSimilarPlayers(player, filters) {
    const rawMaxAge = String(filters.maxAge ?? "").trim();
    let parsedMaxAge = null;
    const rawMin90s = String(filters.min90s ?? "").trim();
    let parsedMin90s = null;

    if (rawMaxAge !== "") {
      const numericAge = Number(rawMaxAge);
      if (!Number.isInteger(numericAge) || numericAge < 15 || numericAge > 45) {
        setErrorMessage("Max Age must be a whole number between 15 and 45.");
        return;
      }
      parsedMaxAge = numericAge;
    }

    if (rawMin90s !== "") {
      const numericMin90s = Number(rawMin90s);
      if (!Number.isFinite(numericMin90s) || numericMin90s < 0) {
        setErrorMessage("Minimum 90s must be a non-negative number.");
        return;
      }
      parsedMin90s = numericMin90s;
    }

    setErrorMessage("");
    setIsLoadingSimilar(true);
    setSelectedPlayer(player);

    try {
      const data = await getSimilarPlayers(player.id, {
        limit: Number(filters.limit),
        maxAge: parsedMaxAge,
        position: filters.position || "",
        league: filters.league || "",
        min90s: parsedMin90s,
      });

      setSelectedPlayer(data.target_player);
      setSimilarPlayers(data.similar_players || []);
      setAppliedFilters(data.filters || null);
    } catch (error) {
      setErrorMessage(error.message || "Failed to fetch similar players.");
    } finally {
      setIsLoadingSimilar(false);
    }
  }

  function handleSelectPlayer(player) {
    setSearchResults([]);

    if (!scatterHighlightWasEdited[0]) {
      setScatterHighlightedPlayers((current) =>
        current.map((name, index) =>
          index === 0 ? player.player_name : name
        )
      );
    }

    fetchSimilarPlayers(player, {
      maxAge,
      position: positionFilter,
      league,
      min90s,
      limit,
    });
  }

  function handleSelectSuggestion(player) {
    setQuery(player.player_name);
    setShouldSuggest(false);
    setSuggestions([]);
    setIsSuggesting(false);
    setIsDropdownOpen(false);
    setSearchActiveIndex(-1);
    handleSelectPlayer(player);
  }

  function handleApplyFilters(event) {
    event.preventDefault();
    if (!selectedPlayer) {
      return;
    }

    fetchSimilarPlayers(selectedPlayer, {
      maxAge,
      position: positionFilter,
      league,
      min90s,
      limit,
    });
  }

  function handleResetFilters() {
    setMaxAge(DEFAULT_FILTERS.maxAge);
    setPositionFilter(DEFAULT_FILTERS.position);
    setLeague(DEFAULT_FILTERS.league);
    setMin90s(DEFAULT_FILTERS.min90s);
    setLimit(DEFAULT_FILTERS.limit);
    setErrorMessage("");

    if (selectedPlayer) {
      fetchSimilarPlayers(selectedPlayer, DEFAULT_FILTERS);
    }
  }

  function handleToggleColumn(key) {
    if (!TABLE_COLUMNS_BY_KEY.has(key)) {
      return;
    }

    let nextKeys;
    if (selectedColumnKeys.includes(key)) {
      if (selectedColumnKeys.length <= 1) {
        return;
      }
      nextKeys = selectedColumnKeys.filter(
        (selectedKey) => selectedKey !== key
      );
    } else {
      if (selectedColumnKeys.length >= 6) {
        return;
      }
      nextKeys = [...selectedColumnKeys, key];
    }

    const orderedKeys = TABLE_METRIC_KEYS.filter((metricKey) =>
      nextKeys.includes(metricKey)
    );
    const defaultKeys = defaultColumns.map((column) => column.key);
    const matchesDefaults =
      orderedKeys.length === defaultKeys.length &&
      defaultKeys.every((defaultKey) => orderedKeys.includes(defaultKey));

    setCustomColumns(matchesDefaults ? null : orderedKeys);
  }

  function handleResetColumns() {
    setCustomColumns(null);
  }

  function refreshScatterData(updateSettings) {
    setScatterData(null);
    setScatterError("");
    setActiveScatterPoint(null);
    setScatterHighlightActiveIndexes([-1, -1]);
    setIsLoadingScatter(true);
    setScatterRequestKey((requestKey) => requestKey + 1);
    updateSettings();
  }

  function handleOpenScatter() {
    refreshScatterData(() => setActiveTab("scatter"));
  }

  const appliedSummaryParts = [];
  if (appliedFilters) {
    if (appliedFilters.limit) {
      appliedSummaryParts.push(`Top ${appliedFilters.limit}`);
    }
    if (
      appliedFilters.max_age !== null &&
      appliedFilters.max_age !== undefined
    ) {
      appliedSummaryParts.push(`Age <= ${appliedFilters.max_age}`);
    }
    if (appliedFilters.position) {
      appliedSummaryParts.push(appliedFilters.position);
    }
    if (appliedFilters.league) {
      appliedSummaryParts.push(appliedFilters.league);
    }
    if (appliedFilters.min_90s !== null && appliedFilters.min_90s !== undefined) {
      appliedSummaryParts.push(`${appliedFilters.min_90s}+ 90s`);
    }
  }
  const appliedSummary = appliedSummaryParts.join(" · ");

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <div className="mx-auto max-w-[1440px] space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <Header theme={theme} onToggleTheme={handleToggleTheme} />

        <div
          role="tablist"
          aria-label="Scouting views"
          className="flex flex-wrap gap-2 border-b border-slate-200 dark:border-slate-800"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "similarity"}
            onClick={() => setActiveTab("similarity")}
            className={`border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
              activeTab === "similarity"
                ? "border-emerald-600 text-emerald-700 dark:text-emerald-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
          >
            Similarity Search
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "compare"}
            onClick={() => setActiveTab("compare")}
            className={`border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
              activeTab === "compare"
                ? "border-emerald-600 text-emerald-700 dark:text-emerald-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
          >
            Compare Players
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "scatter"}
            onClick={handleOpenScatter}
            className={`border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
              activeTab === "scatter"
                ? "border-emerald-600 text-emerald-700 dark:text-emerald-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
          >
            Scatter Plot
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === "profile"}
            onClick={() => setActiveTab("profile")}
            className={`border-b-2 px-4 py-3 text-sm font-semibold transition-colors ${
              activeTab === "profile"
                ? "border-emerald-600 text-emerald-700 dark:text-emerald-400"
                : "border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
          >
            Player Profile
          </button>
        </div>

        {activeTab === "similarity" ? (
          <>
            <SearchBar
              query={query}
              isSearching={isSearching}
              suggestions={suggestions}
              isSuggesting={isSuggesting}
              isDropdownOpen={isDropdownOpen}
              onQueryChange={handleQueryChange}
              onSubmit={handleSearch}
              onSuggestionSelect={handleSelectSuggestion}
              onCloseDropdown={closeMainSearchDropdown}
              activeIndex={searchActiveIndex}
              onActiveIndexChange={setSearchActiveIndex}
              onInputKeyDown={handleMainSearchKeyDown}
            />

            <ErrorBanner message={errorMessage} />

            {searchResults.length > 1 && (
              <SearchResults
                results={searchResults}
                selectedPlayerId={selectedPlayer?.id}
                hasSearched={hasSearched}
                isSearching={isSearching}
                onSelectPlayer={handleSelectPlayer}
              />
            )}

            {selectedPlayer && (
              <div className="space-y-6">
                <PlayerSummaryCard
                  player={selectedPlayer}
                  isLoadingStats={
                    isLoadingSimilar && selectedPlayer.gls_p90 === undefined
                  }
                />

                <section className="space-y-4">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                      Top Similar Players
                    </h2>
                    {appliedSummary && (
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-400">
                        {appliedSummary}
                      </span>
                    )}
                  </div>

                  <SimilarityFilters
                    maxAge={maxAge}
                    positionFilter={positionFilter}
                    league={league}
                    leagues={leagues}
                    min90s={min90s}
                    limit={limit}
                    isLoading={isLoadingSimilar}
                    isLoadingLeagues={isLoadingLeagues}
                    onMaxAgeChange={setMaxAge}
                    onPositionChange={setPositionFilter}
                    onLeagueChange={setLeague}
                    onMin90sChange={setMin90s}
                    onLimitChange={(value) => setLimit(Number(value))}
                    onApply={handleApplyFilters}
                    onReset={handleResetFilters}
                  />

                  <SimilarPlayersTable
                    players={similarPlayers}
                    targetPlayer={selectedPlayer}
                    activeColumns={activeColumns}
                    metricGroups={TABLE_METRIC_GROUPS}
                    selectedColumnKeys={selectedColumnKeys}
                    isColumnsPopoverOpen={isColumnsPopoverOpen}
                    theme={theme}
                    isLoading={isLoadingSimilar}
                    onSelectPlayer={handleSelectPlayer}
                    onComparePlayer={(player) =>
                      handleQuickCompare(player, true)
                    }
                    onToggleColumnsPopover={() =>
                      setIsColumnsPopoverOpen((isOpen) => !isOpen)
                    }
                    onToggleColumn={handleToggleColumn}
                    onResetColumns={handleResetColumns}
                  />
                </section>
              </div>
            )}
          </>
        ) : activeTab === "compare" ? (
          <PlayerCompare
            RadarChartComponent={RadarChart}
            playerAQuery={playerAQuery}
            playerBQuery={playerBQuery}
            playerASuggestions={playerASuggestions}
            playerBSuggestions={playerBSuggestions}
            isSuggestingA={isSuggestingA}
            isSuggestingB={isSuggestingB}
            isDropdownOpenA={isDropdownOpenA}
            isDropdownOpenB={isDropdownOpenB}
            playerA={playerA}
            playerB={playerB}
            comparisonData={comparisonData}
            isComparing={isComparing}
            compareError={compareError}
            onPlayerAQueryChange={handlePlayerAQueryChange}
            onPlayerBQueryChange={handlePlayerBQueryChange}
            onPlayerASelect={handleSelectPlayerA}
            onPlayerBSelect={handleSelectPlayerB}
            onClosePlayerADropdown={closePlayerADropdown}
            onClosePlayerBDropdown={closePlayerBDropdown}
            onSwapPlayers={handleSwapPlayers}
            playerAActiveIndex={playerAActiveIndex}
            playerBActiveIndex={playerBActiveIndex}
            onPlayerAActiveIndexChange={setPlayerAActiveIndex}
            onPlayerBActiveIndexChange={setPlayerBActiveIndex}
            onPlayerAKeyDown={handlePlayerAKeyDown}
            onPlayerBKeyDown={handlePlayerBKeyDown}
          />
        ) : activeTab === "profile" ? (
          <PlayerProfile
            profileData={profileData}
            RadarChartComponent={RadarChart}
            onFindSimilar={handleFindSimilar}
            onCompare={handleCompareFromProfile}
            profileSearchQuery={profileSearchQuery}
            profileSearchSuggestions={profileSearchSuggestions}
            isSuggestingProfile={isSuggestingProfile}
            isProfileSearchDropdownOpen={isProfileSearchDropdownOpen}
            profileSearchError={profileSearchError}
            isLoadingProfile={isLoadingProfile}
            profileError={profileError}
            onProfileSearchQueryChange={handleProfileSearchQueryChange}
            onProfileSearchSelect={handleSelectProfileSuggestion}
            onCloseProfileSearchDropdown={closeProfileSearchDropdown}
            profileSearchActiveIndex={profileSearchActiveIndex}
            onProfileSearchActiveIndexChange={setProfileSearchActiveIndex}
            onProfileSearchKeyDown={handleProfileSearchKeyDown}
          />
        ) : (
          <section className="space-y-5">
            <div className="space-y-3">
              <div>
                <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                  Scatter Plot
                </h2>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
                  Explore how two scouting metrics relate across player
                  profiles.
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                {SCATTER_PRESETS.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() =>
                      refreshScatterData(() => {
                        setScatterX(preset.x);
                        setScatterY(preset.y);
                        setScatterPosition(preset.position);
                      })
                    }
                    className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-emerald-500 hover:bg-emerald-50 hover:text-emerald-800 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:border-emerald-700 dark:hover:bg-emerald-950/40 dark:hover:text-emerald-300"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
                <label className={SCATTER_LABEL_CLASS}>
                  X Axis
                  <select
                    value={scatterX}
                    onChange={(event) =>
                      refreshScatterData(() =>
                        setScatterX(event.target.value)
                      )
                    }
                    className={SCATTER_SELECT_CLASS}
                  >
                    {TABLE_METRIC_GROUPS.map((group) => (
                      <optgroup key={group.label} label={group.label}>
                        {group.metrics.map((metric) => (
                          <option key={metric.key} value={metric.key}>
                            {metric.label}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </label>

                <label className={SCATTER_LABEL_CLASS}>
                  Y Axis
                  <select
                    value={scatterY}
                    onChange={(event) =>
                      refreshScatterData(() =>
                        setScatterY(event.target.value)
                      )
                    }
                    className={SCATTER_SELECT_CLASS}
                  >
                    {TABLE_METRIC_GROUPS.map((group) => (
                      <optgroup key={group.label} label={group.label}>
                        {group.metrics.map((metric) => (
                          <option key={metric.key} value={metric.key}>
                            {metric.label}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </label>

                <label className={SCATTER_LABEL_CLASS}>
                  Position
                  <select
                    value={scatterPosition}
                    onChange={(event) =>
                      refreshScatterData(() =>
                        setScatterPosition(event.target.value)
                      )
                    }
                    className={SCATTER_SELECT_CLASS}
                  >
                    <option value="All">All Positions</option>
                    <option value="DF">Defender (DF)</option>
                    <option value="MF">Midfielder (MF)</option>
                    <option value="FW">Forward (FW)</option>
                  </select>
                </label>

                <label className={SCATTER_LABEL_CLASS}>
                  League
                  <select
                    value={scatterLeague}
                    onChange={(event) =>
                      refreshScatterData(() =>
                        setScatterLeague(event.target.value)
                      )
                    }
                    disabled={isLoadingLeagues}
                    className={SCATTER_SELECT_CLASS}
                  >
                    <option value="">
                      {isLoadingLeagues ? "Loading leagues..." : "All Leagues"}
                    </option>
                    {leagues.map((leagueName) => (
                      <option key={leagueName} value={leagueName}>
                        {leagueName}
                      </option>
                    ))}
                  </select>
                </label>

                <label className={SCATTER_LABEL_CLASS}>
                  Minimum 90s
                  <select
                    value={scatterMin90s}
                    onChange={(event) =>
                      refreshScatterData(() =>
                        setScatterMin90s(event.target.value)
                      )
                    }
                    className={SCATTER_SELECT_CLASS}
                  >
                    <option value="">Any</option>
                    {[5, 10, 15, 20].map((minimum) => (
                      <option key={minimum} value={minimum}>
                        {minimum}+
                      </option>
                    ))}
                  </select>
                </label>

                {["A", "B"].map((slot, index) => {
                  const inputId = `scatter-highlight-player-${slot.toLowerCase()}`;
                  const suggestionsId = `scatter-highlight-suggestions-${slot.toLowerCase()}`;
                  const value = effectiveScatterHighlightedPlayers[index];
                  const search = scatterHighlightQueries[index];
                  const suggestions = scatterHighlightSuggestions[index];

                  return (
                    <label
                      key={slot}
                      htmlFor={inputId}
                      className={SCATTER_LABEL_CLASS}
                    >
                      <span className="flex items-center gap-1.5">
                        <span
                          className={`h-2.5 w-2.5 rounded-full ${
                            index === 0 ? "bg-emerald-500" : "bg-blue-500"
                          }`}
                        />
                        Player {slot} ({index === 0 ? "Green" : "Blue"})
                      </span>
                      <div className="relative">
                        <input
                          id={inputId}
                          type="text"
                          value={value}
                          onChange={(event) => {
                            setScatterHighlightedPlayers((current) =>
                              current.map((name, slotIndex) =>
                                slotIndex === index
                                  ? event.target.value
                                  : name
                              )
                            );
                            setScatterHighlightActiveIndexes((current) =>
                              current.map((activeIndex, slotIndex) =>
                                slotIndex === index ? -1 : activeIndex
                              )
                            );
                            setScatterHighlightWasEdited((current) =>
                              current.map((edited, slotIndex) =>
                                slotIndex === index ? true : edited
                              )
                            );
                            setScatterHighlightDropdownsOpen((current) =>
                              current.map((isOpen, slotIndex) =>
                                slotIndex === index ? true : isOpen
                              )
                            );
                          }}
                          onFocus={() => {
                            if (value.trim()) {
                              setScatterHighlightDropdownsOpen((current) =>
                                current.map((isOpen, slotIndex) =>
                                  slotIndex === index ? true : isOpen
                                )
                              );
                            }
                          }}
                          onBlur={() => closeScatterHighlightDropdown(index)}
                          onKeyDown={(event) =>
                            handleScatterHighlightKeyDown(event, index)
                          }
                          placeholder="Search name or squad"
                          autoComplete="off"
                          aria-autocomplete="list"
                          aria-expanded={scatterHighlightDropdownsOpen[index]}
                          aria-controls={suggestionsId}
                          aria-activedescendant={
                            scatterHighlightActiveIndexes[index] >= 0
                              ? `${inputId}-option-${scatterHighlightActiveIndexes[index]}`
                              : undefined
                          }
                          className={`w-full ${SCATTER_SELECT_CLASS} pr-9`}
                        />
                        {value && (
                          <button
                            type="button"
                            aria-label={`Clear Player ${slot} highlight`}
                            onClick={() => {
                              setScatterHighlightedPlayers((current) =>
                                current.map((name, slotIndex) =>
                                  slotIndex === index ? "" : name
                                )
                              );
                              setScatterHighlightWasEdited((current) =>
                                current.map((edited, slotIndex) =>
                                  slotIndex === index ? true : edited
                                )
                              );
                              closeScatterHighlightDropdown(index);
                            }}
                            className="absolute right-2 top-1/2 -translate-y-1/2 rounded px-1 text-lg leading-none text-slate-400 transition-colors hover:text-slate-700 dark:text-slate-500 dark:hover:text-slate-200"
                          >
                            ×
                          </button>
                        )}
                        {scatterHighlightDropdownsOpen[index] && search && (
                          <div
                            id={suggestionsId}
                            role="listbox"
                            className="absolute left-0 right-0 top-full z-30 mt-1 max-h-60 overflow-y-auto rounded-lg border border-slate-200 bg-white py-1 shadow-lg dark:border-slate-700 dark:bg-slate-900"
                          >
                            {suggestions.length > 0 ? (
                              suggestions.map((point, suggestionIndex) => {
                                const isActive =
                                  suggestionIndex ===
                                  scatterHighlightActiveIndexes[index];
                                return (
                                <button
                                  key={point.id}
                                  id={`${inputId}-option-${suggestionIndex}`}
                                  type="button"
                                  role="option"
                                  aria-selected={isActive}
                                  onMouseDown={(event) =>
                                    event.preventDefault()
                                  }
                                  onMouseEnter={() =>
                                    setScatterHighlightActiveIndexes(
                                      (current) =>
                                        current.map(
                                          (activeIndex, slotIndex) =>
                                            slotIndex === index
                                              ? suggestionIndex
                                              : activeIndex
                                        )
                                    )
                                  }
                                  onClick={() =>
                                    handleSelectScatterHighlight(index, point)
                                  }
                                  ref={(node) => {
                                    scatterHighlightOptionRefs.current[index][
                                      suggestionIndex
                                    ] = node;
                                  }}
                                  className={`flex w-full items-center justify-between gap-3 px-3 py-2 text-left transition-colors ${
                                    isActive
                                      ? "bg-emerald-50 text-emerald-900 dark:bg-emerald-500/20 dark:text-white"
                                      : "text-slate-900 hover:bg-slate-100 dark:text-slate-100 dark:hover:bg-slate-800"
                                  }`}
                                >
                                  <span className="truncate text-sm font-medium">
                                    {point.name}
                                  </span>
                                  <span
                                    className={`truncate text-right text-xs ${
                                      isActive
                                        ? "text-emerald-800 dark:text-emerald-100"
                                        : "text-slate-500 dark:text-slate-400"
                                    }`}
                                  >
                                    {[point.position, point.squad]
                                      .filter(Boolean)
                                      .join(" · ")}
                                  </span>
                                </button>
                                );
                              })
                            ) : (
                              <p className="px-3 py-2 text-sm text-slate-500 dark:text-slate-400">
                                No matching players in this plot.
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            {scatterError && (
              <p
                role="alert"
                className="rounded-lg border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700 dark:border-rose-900 dark:bg-rose-950/40 dark:text-rose-300"
              >
                {scatterError}
              </p>
            )}
            {isLoadingScatter ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400">
                Loading scatter plot...
              </div>
            ) : (
              scatterData && (
                <ScatterPlot
                  data={scatterData}
                  highlightedPlayers={effectiveScatterHighlightedPlayers}
                  activePoint={activeScatterPoint}
                  metricLabels={SCATTER_METRIC_LABELS}
                  metricDescriptions={SCATTER_METRIC_DESCRIPTIONS}
                  onSelectPoint={setActiveScatterPoint}
                  onClosePoint={() => setActiveScatterPoint(null)}
                  onViewProfile={handleViewProfile}
                  onFindSimilar={handleFindSimilar}
                  onCompare={handleQuickCompare}
                />
              )
            )}
          </section>
        )}
      </div>
    </div>
  );
}