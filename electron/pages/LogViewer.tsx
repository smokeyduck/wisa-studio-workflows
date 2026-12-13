import React, { useState, useEffect, useRef, useMemo, useCallback } from "react";
import "./logs.css";
import { translateDesktopMessage } from "../src/desktopMessages";

const LogViewer: React.FC = () => {
  const [locale, setLocale] = useState(() => new URLSearchParams(window.location.search).get("locale") === "vi" ? "vi" : "en");
  const t = (message: string, values?: Record<string, string>) => translateDesktopMessage(locale, message, values);
  useEffect(() => window.api?.settings?.onLogViewerLocale?.(setLocale), []);
  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = translateDesktopMessage(locale, "Server Logs");
  }, [locale]);
  const [logs, setLogs] = useState<string[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [autoScroll, setAutoScroll] = useState(true);
  const [logLevel, setLogLevel] = useState<"all" | "info" | "warn" | "error">("all");
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(new Set());
  const [lastClickedIndex, setLastClickedIndex] = useState<number | null>(null);
  const [copied, setCopied] = useState(false);
  const [allCopied, setAllCopied] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStartIndex, setDragStartIndex] = useState<number | null>(null);
  const dragStartMousePos = useRef<{ x: number; y: number } | null>(null);
  const logsEndRef = useRef<HTMLDivElement>(null);
  const logsContainerRef = useRef<HTMLDivElement>(null);
  const prevLogsLengthRef = useRef<number>(0);

  const loadLogs = useCallback(async () => {
    try {
      const fetchedLogs = await window.api.getLogs();
      setLogs(fetchedLogs);
    } catch (error) {
      console.error("Failed to load logs:", error);
    }
  }, []);

  useEffect(() => {
    loadLogs();

    if (window.api?.onServerLog) {
      const handleLog = (message: string) => {
        setLogs((prev) => [...prev, message]);
      };
      const unsubscribe = window.api.onServerLog(handleLog);
      return () => {
        unsubscribe?.();
      };
    }
  }, [loadLogs]);

  useEffect(() => {
    const interval = setInterval(loadLogs, 2000);
    return () => clearInterval(interval);
  }, [loadLogs]);

  const filteredLogs = useMemo(() => {
    let filtered = logs;

    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter((log) => log.toLowerCase().includes(term));
    }

    if (logLevel !== "all") {
      filtered = filtered.filter((log) => {
        const logLower = log.toLowerCase();
        if (logLevel === "error") {
          return logLower.includes("error") || logLower.includes("exception");
        } else if (logLevel === "warn") {
          return logLower.includes("warn") || logLower.includes("warning");
        } else if (logLevel === "info") {
          return logLower.includes("info") && !logLower.includes("error") && !logLower.includes("warn");
        }
        return true;
      });
    }

    return filtered;
  }, [logs, searchTerm, logLevel]);

  const logClassNames = useMemo(() => {
    return filteredLogs.map((log) => {
      const logLower = log.toLowerCase();
      if (logLower.includes("error") || logLower.includes("exception")) return "log-error";
      if (logLower.includes("warn") || logLower.includes("warning")) return "log-warn";
      return "log-info";
    });
  }, [filteredLogs]);

  const filteredLogsLength = filteredLogs.length;
  useEffect(() => {
    if (autoScroll && logsEndRef.current && filteredLogsLength > prevLogsLengthRef.current) {
      logsEndRef.current.scrollIntoView({ behavior: "auto" });
    }
    prevLogsLengthRef.current = filteredLogsLength;
  }, [filteredLogs, autoScroll, filteredLogsLength]);

  useEffect(() => {
    if (selectedIndices.size > 0) {
      const selectedLogsText = Array.from(selectedIndices)
        .sort((a, b) => a - b)
        .map((i) => filteredLogs[i])
        .join("\n");
      window.api.clipboard.writeText(selectedLogsText);
      setCopied(true);
      const timer = setTimeout(() => setCopied(false), 1500);
      return () => clearTimeout(timer);
    }
  }, [selectedIndices, filteredLogs]);

  const handleClearLogs = useCallback(async () => {
    try {
      await window.api.clearLogs();
      setLogs([]);
      setSelectedIndices(new Set());
    } catch (error) {
      console.error("Failed to clear logs:", error);
    }
  }, []);

  const handleCopyLogs = useCallback(() => {
    const logText = filteredLogs.join("\n");
    window.api.clipboard.writeText(logText);
    setAllCopied(true);
    setTimeout(() => setAllCopied(false), 2000);
  }, [filteredLogs]);

  const handleLogClick = useCallback((index: number, event: React.MouseEvent) => {
    if (isDragging) return;

    setSelectedIndices((prev) => {
      const newSelection = new Set(prev);

      if (event.shiftKey && lastClickedIndex !== null) {
        const start = Math.min(lastClickedIndex, index);
        const end = Math.max(lastClickedIndex, index);
        for (let i = start; i <= end; i++) {
          newSelection.add(i);
        }
      } else if (event.metaKey || event.ctrlKey) {
        if (newSelection.has(index)) {
          newSelection.delete(index);
        } else {
          newSelection.add(index);
        }
      } else {
        newSelection.clear();
        newSelection.add(index);
      }

      return newSelection;
    });
    setLastClickedIndex(index);
  }, [lastClickedIndex, isDragging]);

  const clearSelection = useCallback(() => {
    setSelectedIndices(new Set());
    setLastClickedIndex(null);
  }, []);

  const handleScroll = useCallback(() => {
    if (!logsContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = logsContainerRef.current;
    const isAtBottom = scrollHeight - scrollTop - clientHeight < 50;
    setAutoScroll(isAtBottom);
  }, []);

  const handleLogMouseDown = useCallback((event: React.MouseEvent, index: number) => {
    dragStartMousePos.current = { x: event.clientX, y: event.clientY };
    setIsDragging(true);
    setDragStartIndex(index);
    setLastClickedIndex(index);

    if (event.metaKey || event.ctrlKey) {
      setSelectedIndices((prev) => {
        const newSelection = new Set(prev);
        if (newSelection.has(index)) {
          newSelection.delete(index);
        } else {
          newSelection.add(index);
        }
        return newSelection;
      });
    } else {
      setSelectedIndices(new Set([index]));
    }
  }, []);

  const handleLogMouseEnter = useCallback((index: number) => {
    if (isDragging && dragStartIndex !== null) {
      const start = Math.min(dragStartIndex, index);
      const end = Math.max(dragStartIndex, index);
      const newSelection = new Set<number>();
      for (let i = start; i <= end; i++) {
        newSelection.add(i);
      }
      setSelectedIndices(newSelection);
    }
  }, [isDragging, dragStartIndex]);

  const handleMouseUp = useCallback((event: MouseEvent) => {
    if (dragStartMousePos.current) {
      const dx = Math.abs(event.clientX - dragStartMousePos.current.x);
      const dy = Math.abs(event.clientY - dragStartMousePos.current.y);
      const hasMoved = dx > 3 || dy > 3;
      setIsDragging(hasMoved);
    }
    setDragStartIndex(null);
    dragStartMousePos.current = null;
  }, []);

  useEffect(() => {
    document.addEventListener("mouseup", handleMouseUp);
    return () => document.removeEventListener("mouseup", handleMouseUp);
  }, [handleMouseUp]);

  const formatCount = useMemo(() => new Intl.NumberFormat(locale), [locale]);
  const statusBarText = [
    t("Showing {shown} of {total} logs", { shown: formatCount.format(filteredLogs.length), total: formatCount.format(logs.length) }),
    selectedIndices.size > 0 ? t("{count} selected", { count: formatCount.format(selectedIndices.size) }) : null,
    copied ? t("Copied to clipboard!") : null
  ].filter(Boolean).join(" • ");

  return (
    <div className="container">
        <div className="controls-container">
          <div className="search-container">
            <input
              type="text"
              className="search-input"
              placeholder={t("Search logs...")}
              aria-label={t("Search logs...")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="filter-container">
            <label htmlFor="log-level">{t("Level:")}</label>
            <select
              id="log-level"
              className="filter-select"
              value={logLevel}
              onChange={(e) => setLogLevel(e.target.value as "all" | "info" | "warn" | "error")}
            >
              <option value="all">{t("All")}</option>
              <option value="info">{t("Info")}</option>
              <option value="warn">{t("Warning")}</option>
              <option value="error">{t("Error")}</option>
            </select>
          </div>

          <div className="button-group">
            <label className="auto-scroll-toggle">
              <input
                type="checkbox"
                checked={autoScroll}
                onChange={(e) => setAutoScroll(e.target.checked)}
              />
              {t("Auto-scroll")}
            </label>
            {selectedIndices.size > 0 && (
              <button className="btn btn-outline" onClick={clearSelection}>
                {t("Clear Selection ({count})", { count: formatCount.format(selectedIndices.size) })}
              </button>
            )}
            <button className={`btn btn-secondary ${allCopied ? 'copied' : ''}`} onClick={handleCopyLogs}>
              {t(allCopied ? "✓ Copied!" : "Copy All")}
            </button>
            <button className="btn btn-danger" onClick={handleClearLogs}>
              {t("Clear logs")}
            </button>
          </div>
        </div>

        <div className="logs-container" ref={logsContainerRef} onScroll={handleScroll}>
          {filteredLogs.length === 0 ? (
            <div className="empty-state">
              <div>{t("No logs to display")}</div>
            </div>
          ) : (
            filteredLogs.map((log, index) => (
              <div
                key={index}
                className={`log-entry ${logClassNames[index]} ${selectedIndices.has(index) ? 'selected' : ''}`}
                onMouseDown={(e) => handleLogMouseDown(e, index)}
                onMouseEnter={() => handleLogMouseEnter(index)}
                onClick={(e) => handleLogClick(index, e)}
                title={t("Click to select • Shift+Click for range • Cmd/Ctrl+Click to toggle • Drag to select range")}
              >
                <span className="log-text">{log}</span>
              </div>
            ))
          )}
          <div ref={logsEndRef} />
        </div>

        <div className="status-bar">
          <span>{statusBarText}</span>
          <span>{t(autoScroll ? "Auto-scroll: ON" : "Auto-scroll: OFF")}</span>
        </div>
    </div>
  );
};

export default LogViewer;
