import React, { useEffect, useRef } from 'react';
import { bootText } from "../desktopMessages";

interface LogContainerProps {
  logs: string[];
  isExpanded: boolean;
  onToggle: () => void;
}

const LogContainer: React.FC<LogContainerProps> = ({ logs, isExpanded, onToggle }) => {
  const logElementRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logElementRef.current) {
      logElementRef.current.scrollTop = logElementRef.current.scrollHeight;
    }
  }, [logs]);

  const handleOpenLogFile = async () => {
    await window.api.system.openLogFile();
  };

  return (
    <div id="log-container" className={isExpanded ? 'expanded' : 'collapsed'}>
      <div id="log-controls">
        <button id="log-toggle" className="log-button" onClick={onToggle}>
          <span>{bootText(isExpanded ? "▼ Hide Log" : "▲ Show Log")}</span>
        </button>
        <button id="open-log-file" className="log-button" aria-label={bootText("Open Log File")} onClick={handleOpenLogFile}>
          <span aria-hidden>📁</span>
        </button>
      </div>
      <div id="log" ref={logElementRef}>
        {logs.map((log, index) => (
          <p key={index} className="log-line">
            {log}
          </p>
        ))}
      </div>
    </div>
  );
};

export default LogContainer;