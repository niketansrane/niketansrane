import { useState } from 'react';

type Mode = 'default' | 'stdout_only' | 'combined' | 'split' | 'null';

interface ModeConfig {
  command: string;
  label: string;
  description: string;
  fd1Destination: string;
  fd2Destination: string;
}

const MODES: Record<Mode, ModeConfig> = {
  default: {
    command: 'command',
    label: 'Default (No Redirection)',
    description: 'Both stdout (1) and stderr (2) write directly to the Terminal console.',
    fd1Destination: 'Terminal (stdout)',
    fd2Destination: 'Terminal (stderr)',
  },
  stdout_only: {
    command: 'command > output.txt',
    label: 'Redirect stdout only',
    description: 'File descriptor 1 (stdout) goes to output.txt. File descriptor 2 (stderr) still goes to the Terminal.',
    fd1Destination: 'output.txt',
    fd2Destination: 'Terminal (stderr)',
  },
  combined: {
    command: 'command > output.log 2>&1',
    label: 'Combine stdout + stderr (2>&1)',
    description: '1 redirects to output.log, then 2>&1 points stderr to wherever stdout is currently pointing (output.log).',
    fd1Destination: 'output.log',
    fd2Destination: 'output.log (via &1)',
  },
  split: {
    command: 'command 1> out.log 2> err.log',
    label: 'Split streams into separate files',
    description: 'stdout writes cleanly to out.log, while error logs write into err.log.',
    fd1Destination: 'out.log',
    fd2Destination: 'err.log',
  },
  null: {
    command: 'command > /dev/null 2>&1',
    label: 'Silence completely (/dev/null)',
    description: 'Both streams are discarded into the OS black hole.',
    fd1Destination: '/dev/null (discarded)',
    fd2Destination: '/dev/null (discarded)',
  },
};

export function ProcessFlowVisualizer() {
  const [activeMode, setActiveMode] = useState<Mode>('combined');
  const [isSimulating, setIsSimulating] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);

  const config = MODES[activeMode];

  const handleSimulate = () => {
    setIsSimulating(true);
    setLogs(['▶ Running: ' + config.command]);

    setTimeout(() => {
      setLogs((prev) => [...prev, '✓ Program initiated [PID: 41829]']);
    }, 400);

    setTimeout(() => {
      setLogs((prev) => [
        ...prev,
        `[FD 1] "Build succeeded in 1.4s" -> Routed to ${config.fd1Destination}`,
      ]);
    }, 900);

    setTimeout(() => {
      setLogs((prev) => [
        ...prev,
        `[FD 2] "Warning: deprecated flag" -> Routed to ${config.fd2Destination}`,
      ]);
    }, 1400);

    setTimeout(() => {
      setLogs((prev) => [...prev, '✔ Process exited with code 0']);
      setIsSimulating(false);
    }, 1800);
  };

  return (
    <div
      style={{
        border: '1px solid var(--border-strong)',
        borderRadius: 'var(--radius-md)',
        padding: 'var(--space-lg)',
        margin: 'var(--space-xl) 0',
        backgroundColor: 'var(--bg-secondary)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-md)' }}>
        <h4 style={{ margin: 0, color: 'var(--text-primary)', fontSize: '16px' }}>
          Interactive Redirection Simulator
        </h4>
        <span
          style={{
            fontSize: '11px',
            backgroundColor: 'var(--bg-tertiary)',
            color: 'var(--accent)',
            padding: '2px 8px',
            borderRadius: '10px',
            textTransform: 'uppercase',
          }}
        >
          React Island
        </span>
      </div>

      <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: 'var(--space-md)' }}>
        Select a redirection syntax to inspect how the shell wires file descriptors:
      </p>

      {/* Mode selection buttons */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-xs)', marginBottom: 'var(--space-md)' }}>
        {(Object.keys(MODES) as Mode[]).map((mode) => (
          <button
            key={mode}
            onClick={() => {
              setActiveMode(mode);
              setLogs([]);
            }}
            style={{
              padding: '6px 12px',
              fontSize: '12px',
              fontFamily: 'var(--font-mono)',
              borderRadius: 'var(--radius-sm)',
              border: activeMode === mode ? '1px solid var(--accent)' : '1px solid var(--border)',
              backgroundColor: activeMode === mode ? 'var(--accent)' : 'var(--bg-primary)',
              color: activeMode === mode ? '#ffffff' : 'var(--text-secondary)',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
          >
            {MODES[mode].command}
          </button>
        ))}
      </div>

      {/* Explanation Box */}
      <div
        style={{
          backgroundColor: 'var(--bg-primary)',
          border: '1px solid var(--border)',
          borderRadius: 'var(--radius-sm)',
          padding: 'var(--space-md)',
          marginBottom: 'var(--space-md)',
        }}
      >
        <div style={{ fontWeight: 600, fontSize: '14px', color: 'var(--text-primary)', marginBottom: '4px' }}>
          {config.label}
        </div>
        <div style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: 'var(--space-sm)' }}>
          {config.description}
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', fontSize: '12px' }}>
          <div style={{ padding: '6px 10px', backgroundColor: 'var(--bg-secondary)', borderRadius: '4px' }}>
            <span style={{ color: 'var(--accent)', fontWeight: 600 }}>FD 1 (stdout)</span> &rarr; {config.fd1Destination}
          </div>
          <div style={{ padding: '6px 10px', backgroundColor: 'var(--bg-secondary)', borderRadius: '4px' }}>
            <span style={{ color: 'var(--accent-strong)', fontWeight: 600 }}>FD 2 (stderr)</span> &rarr; {config.fd2Destination}
          </div>
        </div>
      </div>

      {/* Execution simulation trigger */}
      <div style={{ display: 'flex', gap: 'var(--space-sm)', alignItems: 'center', marginBottom: 'var(--space-sm)' }}>
        <button
          onClick={handleSimulate}
          disabled={isSimulating}
          style={{
            padding: '8px 16px',
            fontSize: '13px',
            fontFamily: 'var(--font-mono)',
            fontWeight: 600,
            backgroundColor: isSimulating ? 'var(--bg-tertiary)' : 'var(--accent)',
            color: '#fff',
            border: 'none',
            borderRadius: 'var(--radius-sm)',
            cursor: isSimulating ? 'not-allowed' : 'pointer',
          }}
        >
          {isSimulating ? 'Simulating...' : '▶ Run Simulation'}
        </button>
        <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
          Trace how standard streams are routed
        </span>
      </div>

      {/* Log Output Canvas */}
      {logs.length > 0 && (
        <div
          style={{
            backgroundColor: 'var(--bg-tertiary)',
            border: '1px solid var(--border)',
            borderRadius: 'var(--radius-sm)',
            padding: 'var(--space-sm) var(--space-md)',
            fontFamily: 'var(--font-mono)',
            fontSize: '12px',
            lineHeight: 1.6,
            color: 'var(--text-primary)',
          }}
        >
          {logs.map((line, idx) => (
            <div key={idx} style={{ color: line.startsWith('▶') ? 'var(--accent)' : line.startsWith('✓') || line.startsWith('✔') ? 'var(--text-primary)' : 'var(--text-secondary)' }}>
              {line}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
