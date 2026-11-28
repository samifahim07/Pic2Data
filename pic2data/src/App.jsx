
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ScanEye,
  FileText,
  ShoppingBag,
  Sprout,
  ImagePlus,
  Upload,
  Code2,
  FileJson,
  Copy,
  Download,
  Trash2,
  CheckCircle2,
  Sun,
  Moon,
  Leaf,
  ArrowUpRight,
  LoaderCircle,
  AlertCircle,
  Clock3,
  ShieldCheck,
  RefreshCw,
  X
} from "lucide-react";

import "./App.css";

/* Configuration */

const API_URL = import.meta.env.DEV
  ? "http://127.0.0.1:8000/api/generate"
  : "https://the-pic-data.onrender.com/api/generate";
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const THEME_KEY = "pic2data-theme";

const THEMES = [
  { id: "light", label: "Light", icon: Sun },
  { id: "dark", label: "Dark", icon: Moon },
  { id: "forest", label: "Forest", icon: Leaf }
];

const MODES = [
  {
    id: "general",
    name: "General Image",
    description: "Objects, scenes & visual details",
    icon: ScanEye
  },
  {
    id: "document",
    name: "Document & OCR",
    description: "Text, tables & document structure",
    icon: FileText
  },
  {
    id: "product",
    name: "Product Analysis",
    description: "Features, labels & packaging",
    icon: ShoppingBag
  },
  {
    id: "plant",
    name: "Plant Analysis",
    description: "Leaf symptoms & visual observations",
    icon: Sprout
  }
];

const MODE_BY_ID = Object.fromEntries(
  MODES.map((item) => [item.id, item])
);

/* Helpers */

function getInitialTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);

    return THEMES.some((item) => item.id === saved)
      ? saved
      : "light";
  } catch {
    return "light";
  }
}

const MOSAIC = Array.from({ length: 70 }, (_, index) => {
  const x = index % 10;
  const y = Math.floor(index / 10);
  const distance = Math.hypot(
    (x - 4.2) / 4.4,
    (y - 3) / 3.2
  );

  return Math.max(
    0,
    Math.min(4, Math.round(4.6 - distance * 4.4))
  );
});

const TOKEN =
  /("(?:\\.|[^"\\])*")(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?/g;

function highlightJSON(text) {
  const nodes = [];
  let last = 0;
  let key = 0;
  let match;

  TOKEN.lastIndex = 0;

  while ((match = TOKEN.exec(text)) !== null) {
    if (match.index > last) {
      nodes.push(text.slice(last, match.index));
    }

    if (match[1] && match[2]) {
      nodes.push(
        <span key={key++} className="tk-key">
          {match[1]}
        </span>,
        match[2]
      );
    } else if (match[1]) {
      nodes.push(
        <span key={key++} className="tk-str">
          {match[0]}
        </span>
      );
    } else if (/^(true|false|null)$/.test(match[0])) {
      nodes.push(
        <span key={key++} className="tk-lit">
          {match[0]}
        </span>
      );
    } else {
      nodes.push(
        <span key={key++} className="tk-num">
          {match[0]}
        </span>
      );
    }

    last = TOKEN.lastIndex;
  }

  if (last < text.length) {
    nodes.push(text.slice(last));
  }

  return nodes;
}

/* Logo */

const LOGO_CELLS = [
  1, 1, 1,
  1, 0, 1,
  1, 1, 1,
  1, 0, 0
];

function Logo({ size = 30 }) {
  return (
    <svg
      className="logo-mark"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <rect
        width="32"
        height="32"
        rx="8"
        className="logo-tile"
      />

      {LOGO_CELLS.map((on, index) => (
        <rect
          key={index}
          x={7 + (index % 3) * 6.5}
          y={3.75 + Math.floor(index / 3) * 6.5}
          width="5"
          height="5"
          rx="1"
          className="logo-pixel"
          opacity={on ? 1 : 0.16}
        />
      ))}
    </svg>
  );
}

function Wordmark() {
  return (
    <span className="brand">
      <Logo />
      <span className="brand-name">Pic2Data</span>
    </span>
  );
}

function Specimen() {
  return (
    <figure className="specimen" aria-hidden="true">
      <div className="specimen-frame">
        <span className="mark mark-tl" />
        <span className="mark mark-tr" />
        <span className="mark mark-bl" />
        <span className="mark mark-br" />

        <div className="mosaic">
          {MOSAIC.map((value, index) => (
            <i
              key={index}
              style={{ "--v": value }}
            />
          ))}
        </div>

        <div className="sweep-track">
          <span className="sweep" />
        </div>
      </div>

      <pre className="specimen-json">
        <span className="tk-faint">{"{"}</span>
        {"\n  "}
        <span className="tk-key">"scene"</span>:{" "}
        <span className="tk-str">"market stall"</span>,
        {"\n  "}
        <span className="tk-key">"objects"</span>:{" "}
        <span className="tk-num">12</span>,
        {"\n  "}
        <span className="tk-key">"text_found"</span>:{" "}
        <span className="tk-lit">true</span>
        {"\n"}
        <span className="tk-faint">{"}"}</span>
      </pre>
    </figure>
  );
}

/* Main App */

function App() {
  const [theme, setTheme] = useState(getInitialTheme);
  const [mode, setMode] = useState("general");

  const [file, setFile] = useState(null);
  const [image, setImage] = useState(null);
  const [result, setResult] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  const [history, setHistory] = useState([]);
  const [dragging, setDragging] = useState(false);

  const inputRef = useRef(null);

  const selectedMode = MODE_BY_ID[mode];
  const ModeIcon = selectedMode.icon;

  const formattedJSON = useMemo(() => {
    return result !== null && result !== undefined
      ? JSON.stringify(result, null, 2)
      : "";
  }, [result]);

  const highlighted = useMemo(() => {
    return formattedJSON
      ? highlightJSON(formattedJSON)
      : null;
  }, [formattedJSON]);

  const hasResult = formattedJSON !== "";
  const lineCount = hasResult
    ? formattedJSON.split("\n").length
    : 0;

  /* Theme */

  useEffect(() => {
    document.documentElement.setAttribute(
      "data-theme",
      theme
    );

    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // Theme works without localStorage.
    }
  }, [theme]);

  /* Preview cleanup */

  useEffect(() => {
    return () => {
      if (image) {
        URL.revokeObjectURL(image);
      }
    };
  }, [image]);

  /* Upload */

  const handleUpload = (selectedFile) => {
    if (!selectedFile) return;

    setError("");

    if (!ALLOWED_TYPES.includes(selectedFile.type)) {
      setError("Please upload a JPG, PNG or WEBP image.");
      return;
    }

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError("Image size must be under 10 MB.");
      return;
    }

    setFile(selectedFile);
    setImage(URL.createObjectURL(selectedFile));
    setResult(null);
    setCopied(false);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  const clearImage = () => {
    setFile(null);
    setImage(null);
    setResult(null);
    setError("");
    setCopied(false);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
  };

  /* Generate JSON */

  const generateJSON = async () => {
    if (!file || loading) return;

    setLoading(true);
    setError("");
    setResult(null);
    setCopied(false);

    const formData = new FormData();

    formData.append("file", file);
    formData.append("mode", mode);

    try {
      const response = await fetch(API_URL, {
        method: "POST",
        body: formData
      });

      let data;

      try {
        data = await response.json();
      } catch {
        throw new Error(
          "The server returned an invalid response."
        );
      }

      if (!response.ok) {
        throw new Error(
          data.detail || "Image processing failed."
        );
      }

      if (data.data === undefined || data.data === null) {
        throw new Error("No structured JSON was returned.");
      }

      setResult(data.data);

      setHistory((previous) => {
        const newItem = {
          id:
            Date.now().toString() +
            "-" +
            Math.random().toString(),
          filename: file.name,
          mode: mode,
          time: new Date().toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit"
          }),
          data: data.data
        };

        return [newItem, ...previous].slice(0, 5);
      });
    } catch (err) {
      const message = err.message || "";

      setError(
        message.includes("Failed to fetch")
          ? "Cannot connect to Pic2Data API. Please check your internet connection or try again later."
          : message || "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  /* Copy and download */

  const copyJSON = async () => {
    if (!hasResult) return;

    try {
      await navigator.clipboard.writeText(formattedJSON);

      setCopied(true);

      setTimeout(() => {
        setCopied(false);
      }, 1800);
    } catch {
      setError("Unable to copy JSON. Please try again.");
    }
  };

  const downloadJSON = () => {
    if (!hasResult) return;

    const blob = new Blob([formattedJSON], {
      type: "application/json"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "pic2data-" + mode + ".json";

    document.body.appendChild(link);
    link.click();
    link.remove();

    URL.revokeObjectURL(url);
  };

  /* Mode and history */

  const selectMode = (modeId) => {
    setMode(modeId);
    setResult(null);
    setError("");
    setCopied(false);
  };

  const viewHistory = (item) => {
    setResult(item.data);
    setMode(item.mode);
    setError("");
    setCopied(false);

    document.getElementById("workspace")?.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });
  };

  /* Render */

  return (
    <div className="app-shell">
      <div className="bg" aria-hidden="true">
        <span className="float f1" />
        <span className="float f2" />
        <span className="float f3" />
      </div>

      {/* Navigation */}

      <header className="nav">
        <div className="wrap nav-inner">
          <a
            href="#top"
            className="brand-link"
            aria-label="Pic2Data home"
            onClick={(event) => {
              event.preventDefault();
              window.scrollTo({
                top: 0,
                behavior: "smooth"
              });
            }}
          >
            <Wordmark />
          </a>

          <div className="nav-status">
            <span className="status-dot" />
            AI workspace
          </div>

          <div className="nav-actions">
            <span className="beta">Beta</span>

            <div
              className="theme-switch"
              role="group"
              aria-label="Theme"
            >
              {THEMES.map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  className={
                    "theme-option " +
                    (theme === id ? "is-active" : "")
                  }
                  onClick={() => setTheme(id)}
                  aria-pressed={theme === id}
                  aria-label={label + " theme"}
                  title={label + " theme"}
                >
                  <Icon size={16} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </header>

      <main id="top" className="main">

        {/* Hero */}

        <section className="wrap hero">
          <div className="hero-copy">
            <h1>
              <span>Your images.</span>
              <span className="hero-second">
                Structured intelligence.
              </span>
            </h1>

            <p className="hero-text">
              Transform visual information into clean,
              meaningful JSON. Upload an image, choose your
              analysis mode, and let AI do the work.
            </p>

            <div className="hero-actions">
              <a className="btn btn-solid btn-lg" href="#workspace">
                Start extracting
              </a>

              <ul className="hero-meta">
                <li>JPEG, PNG and WEBP</li>
                <li>Up to 10 MB</li>
                <li>Four analysis modes</li>
              </ul>
            </div>
          </div>

          <Specimen />
        </section>

        {/* Modes */}

        <section
          className="wrap section"
          aria-labelledby="modes-title"
        >
          <div className="section-head">
            <h2 id="modes-title">Analysis mode</h2>
            <p>Choose what the model looks for.</p>
          </div>

          <div
            className="modes"
            role="group"
            aria-label="Analysis mode"
          >
            {MODES.map((item) => {
              const Icon = item.icon;
              const active = mode === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  className={
                    "mode " +
                    (active ? "is-active" : "")
                  }
                  onClick={() => selectMode(item.id)}
                  aria-pressed={active}
                >
                  <span className="mode-top">
                    <Icon size={20} />
                    {active && <CheckCircle2 size={16} />}
                  </span>

                  <strong>{item.name}</strong>
                  <small>{item.description}</small>
                </button>
              );
            })}
          </div>
        </section>

        {/* Workspace */}

        <section
          id="workspace"
          className="wrap section"
          aria-labelledby="workspace-title"
        >
          <div className="section-head">
            <h2 id="workspace-title">
              Extraction workspace
            </h2>

            <p>
              {loading
                ? "Analyzing your image"
                : hasResult
                  ? "Extraction complete"
                  : "Ready for an image"}
            </p>
          </div>

          <div className="workspace">

            {/* Source pane */}

            <div className="pane">
              <div className="pane-head">
                <div className="pane-title">
                  <ImagePlus size={18} />
                  <h3>Source image</h3>
                </div>

                {file && (
                  <button
                    type="button"
                    className="btn btn-ghost"
                    onClick={clearImage}
                  >
                    <Trash2 size={14} />
                    Clear
                  </button>
                )}
              </div>

              <div className="pane-body">
                <div
                  className={
                    "dropzone " +
                    (dragging ? "is-dragging " : "") +
                    (image ? "has-image" : "")
                  }
                  onDragOver={(event) => {
                    event.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={(event) => {
                    event.preventDefault();

                    if (
                      !event.currentTarget.contains(
                        event.relatedTarget
                      )
                    ) {
                      setDragging(false);
                    }
                  }}
                  onDrop={(event) => {
                    event.preventDefault();
                    setDragging(false);
                    handleUpload(event.dataTransfer.files[0]);
                  }}
                  onClick={() => {
                    if (!image) {
                      inputRef.current?.click();
                    }
                  }}
                  onKeyDown={(event) => {
                    if (
                      !image &&
                      (event.key === "Enter" ||
                        event.key === " ")
                    ) {
                      event.preventDefault();
                      inputRef.current?.click();
                    }
                  }}
                  {...(!image
                    ? {
                        role: "button",
                        tabIndex: 0,
                        "aria-label":
                          "Upload an image. Drop a file here or press Enter to browse."
                      }
                    : {})}
                >
                  {image ? (
                    <img
                      src={image}
                      alt="Uploaded image preview"
                      className="preview"
                    />
                  ) : (
                    <div className="drop-empty">
                      <span className="drop-icon">
                        <Upload size={22} />
                      </span>

                      <h4>Drop an image here</h4>

                      <p>
                        or{" "}
                        <span className="link-text">
                          browse files
                        </span>{" "}
                        from your device
                      </p>

                      <small>
                        JPEG, PNG or WEBP, up to 10 MB
                      </small>
                    </div>
                  )}

                  <input
                    ref={inputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    hidden
                    onChange={(event) => {
                      handleUpload(event.target.files[0]);
                    }}
                  />
                </div>

                {file && (
                  <div className="file-row">
                    <FileJson size={18} className="file-icon" />

                    <div className="file-info">
                      <strong title={file.name}>
                        {file.name}
                      </strong>

                      <small>
                        {(file.size / 1024).toFixed(1)} KB,{" "}
                        {file.type
                          .replace("image/", "")
                          .toUpperCase()}
                      </small>
                    </div>

                    <button
                      type="button"
                      className="btn btn-ghost"
                      onClick={() => inputRef.current?.click()}
                      aria-label="Replace image"
                    >
                      <RefreshCw size={14} />
                      Replace
                    </button>
                  </div>
                )}

                <div className="mode-row">
                  <span className="mode-row-label">
                    Analysis mode
                  </span>

                  <span className="mode-row-value">
                    <ModeIcon size={16} />
                    {selectedMode.name}
                  </span>
                </div>

                <button
                  type="button"
                  className="btn btn-solid btn-xl"
                  disabled={!file || loading}
                  onClick={generateJSON}
                >
                  {loading ? (
                    <>
                      <LoaderCircle
                        size={18}
                        className="spin"
                      />
                      Analyzing image
                    </>
                  ) : (
                    <>
                      Generate structured JSON
                      <ArrowUpRight size={17} />
                    </>
                  )}
                </button>

                <p className="privacy">
                  <ShieldCheck size={14} />
                  Your image is processed through the Pic2Data API.
                </p>
              </div>
            </div>

            {/* Output pane */}

            <div className="pane">
              <div className="pane-head">
                <div className="pane-title">
                  <Code2 size={18} />
                  <h3>Structured output</h3>
                </div>

                {hasResult && !loading && (
                  <span className="valid">
                    <CheckCircle2 size={14} />
                    Valid JSON
                  </span>
                )}
              </div>

              <div className="pane-body">
                {error && (
                  <div className="error" role="alert">
                    <AlertCircle size={17} />
                    <span>{error}</span>

                    <button
                      type="button"
                      aria-label="Dismiss error"
                      onClick={() => setError("")}
                    >
                      <X size={15} />
                    </button>
                  </div>
                )}

                <div
                  className="json-body"
                  aria-live="polite"
                  aria-busy={loading}
                >
                  {loading ? (
                    <div className="processing">
                      <div
                        className="skeleton"
                        aria-hidden="true"
                      >
                        <span style={{ width: "30%" }} />
                        <span style={{ width: "62%" }} />
                        <span style={{ width: "48%" }} />
                        <span style={{ width: "71%" }} />
                        <span style={{ width: "40%" }} />
                        <span style={{ width: "56%" }} />
                      </div>

                      <h4>Reading your image</h4>
                      <p>
                        Extracting structured information with Groq Vision.
                      </p>
                    </div>
                  ) : hasResult ? (
                    <pre className="json-output">
                      {highlighted}
                    </pre>
                  ) : (
                    <div className="empty">
                      <span
                        className="empty-glyph"
                        aria-hidden="true"
                      >
                        {"{ }"}
                      </span>

                      <h4>No output yet</h4>

                      <p>
                        Upload an image, choose a mode, then
                        generate structured JSON.
                      </p>
                    </div>
                  )}
                </div>

                <div className="output-bar">
                  <div className="output-meta">
                    <span>
                      pic2data-{mode}.json
                    </span>

                    {hasResult && (
                      <span>{lineCount} lines</span>
                    )}
                  </div>

                  <div className="output-actions">
                    <button
                      type="button"
                      className="btn btn-outline"
                      disabled={!hasResult}
                      onClick={copyJSON}
                    >
                      {copied ? (
                        <CheckCircle2 size={15} />
                      ) : (
                        <Copy size={15} />
                      )}

                      {copied ? "Copied" : "Copy"}
                    </button>

                    <button
                      type="button"
                      className="btn btn-solid"
                      disabled={!hasResult}
                      onClick={downloadJSON}
                    >
                      <Download size={15} />
                      Export
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* History */}

        <section
          className="wrap section"
          aria-labelledby="history-title"
        >
          <div className="section-head">
            <h2 id="history-title">
              Recent extractions
            </h2>

            <p>
              The last five results from this session.
            </p>
          </div>

          {history.length === 0 ? (
            <div className="history-empty">
              <Clock3 size={17} />
              Extractions you run appear here, so you can restore them.
            </div>
          ) : (
            <ul className="history">
              {history.map((item) => (
                <li
                  className="history-item"
                  key={item.id}
                >
                  <FileJson
                    size={18}
                    className="file-icon"
                  />

                  <div className="history-name">
                    <strong title={item.filename}>
                      {item.filename}
                    </strong>

                    <small>
                      {MODE_BY_ID[item.mode]?.name}
                    </small>
                  </div>

                  <span className="history-time">
                    {item.time}
                  </span>

                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => viewHistory(item)}
                  >
                    Restore
                    <ArrowUpRight size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      {/* Footer */}

      <footer className="footer">
        <div className="wrap footer-inner">
          <Wordmark />
          <span>
            Your images. Structured intelligence.
          </span>
          <span>© 2026 Pic2Data</span>
        </div>
      </footer>
    </div>
  );
}

export default App;
