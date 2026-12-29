import React, { useState } from "react";
import {
  Gamepad2,
  Trophy,
  Flame,
  Dices,
  Plus,
  Trash2,
  Clock,
  RotateCcw,
  Sparkles,
  HelpCircle,
  Users,
  Bot,
  CheckCircle2,
  Palette,
} from "lucide-react";
import { toast } from "sonner";
import { usePortalHandlerStore } from "../../../store/portalHandlerStore";
import Button from "../../../components/ui/Button";
import FieldCounterLabel from "../../orders/components/FieldCounterLabel";
import { PORTAL_LIMITS, validatePortalText } from "../utils/portalValidation";

const STATUS_OPTIONS = ["Active", "In Development", "Coming Soon"];
const COLOR_PRESETS = [
  "#EF4444", "#F59E0B", "#10B981", "#3B82F6",
  "#8B5CF6", "#EC4899", "#F97316", "#14B8A6",
];

export default function TableGamesTab() {
  const {
    portalData,
    toggleTableGamesMaster,
    toggleGameEnabled,
    updateGameField,
    addTriviaQuestion,
    deleteTriviaQuestion,
    addDare,
    deleteDare,
    resetDefaultGames,
  } = usePortalHandlerStore();

  const games = portalData?.tableGames || {
    enabled: true,
    trivia: { enabled: true, title: "Foodie Trivia Showdown", status: "Active", timerSeconds: 15, questions: [] },
    dareSpin: { enabled: true, title: "Table Dare & Spin", status: "Active", dares: [] },
    ticTacToe: { enabled: true, title: "Table Tic-Tac-Toe", status: "Active", mode: "pvp" },
  };

  const [activeGameSubtab, setActiveGameSubtab] = useState("trivia");

  // New Question form state
  const [newQuestionText, setNewQuestionText] = useState("");
  const [newOptions, setNewOptions] = useState(["", "", "", ""]);
  const [newCorrectIndex, setNewCorrectIndex] = useState(0);
  const [newExplanation, setNewExplanation] = useState("");
  const [triviaTouched, setTriviaTouched] = useState({ question: false, options: false, explanation: false });

  // New Dare form state
  const [newDareText, setNewDareText] = useState("");
  const [newDareColor, setNewDareColor] = useState(COLOR_PRESETS[0]);
  const [dareTouched, setDareTouched] = useState(false);

  const questionError =
    triviaTouched.question || newQuestionText.length > 0
      ? validatePortalText(newQuestionText, {
          label: "Question",
          required: true,
          min: 5,
          max: PORTAL_LIMITS.TRIVIA_QUESTION,
        })
      : "";

  const optionErrors = newOptions.map((opt) =>
    triviaTouched.options || opt.length > 0
      ? validatePortalText(opt, {
          label: "Option",
          required: true,
          min: 1,
          max: PORTAL_LIMITS.TRIVIA_OPTION,
        })
      : ""
  );

  const explanationError =
    triviaTouched.explanation || newExplanation.length > 0
      ? validatePortalText(newExplanation, {
          label: "Explanation",
          max: PORTAL_LIMITS.TRIVIA_EXPLANATION,
        })
      : "";

  const dareError =
    dareTouched || newDareText.length > 0
      ? validatePortalText(newDareText, {
          label: "Dare challenge",
          required: true,
          min: 3,
          max: PORTAL_LIMITS.DARE_TEXT,
        })
      : "";

  const handleCreateQuestion = (e) => {
    e.preventDefault();
    setTriviaTouched({ question: true, options: true, explanation: true });
    const qErr = validatePortalText(newQuestionText, {
      label: "Question",
      required: true,
      min: 5,
      max: PORTAL_LIMITS.TRIVIA_QUESTION,
    });
    const optErr = newOptions
      .map((opt) =>
        validatePortalText(opt, {
          label: "Option",
          required: true,
          min: 1,
          max: PORTAL_LIMITS.TRIVIA_OPTION,
        })
      )
      .find(Boolean);
    const expErr = validatePortalText(newExplanation, {
      label: "Explanation",
      max: PORTAL_LIMITS.TRIVIA_EXPLANATION,
    });

    const firstErr = qErr || optErr || expErr;
    if (firstErr) {
      toast.error(firstErr);
      return;
    }

    const cleanOptions = newOptions.map((o) => o.trim());
    if (new Set(cleanOptions.map((o) => o.toLowerCase())).size < 4) {
      toast.error("Please enter 4 distinct answer options.");
      return;
    }

    addTriviaQuestion({
      question: newQuestionText.trim(),
      options: cleanOptions,
      correctIndex: Number(newCorrectIndex),
      explanation: newExplanation.trim() || "Great knowledge!",
    });

    setNewQuestionText("");
    setNewOptions(["", "", "", ""]);
    setNewCorrectIndex(0);
    setNewExplanation("");
    setTriviaTouched({ question: false, options: false, explanation: false });
  };

  const handleCreateDare = (e) => {
    e.preventDefault();
    setDareTouched(true);
    const err = validatePortalText(newDareText, {
      label: "Dare challenge",
      required: true,
      min: 3,
      max: PORTAL_LIMITS.DARE_TEXT,
    });
    if (err) {
      toast.error(err);
      return;
    }
    addDare(newDareText.trim(), newDareColor);
    setNewDareText("");
    setDareTouched(false);
  };

  return (
    <div className="bg-surface rounded-2xl border border-theme p-4 sm:p-6 space-y-6">
      {/* Header & Master Feature Toggle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-theme">
        <div className="flex items-start sm:items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-surface-raised border border-theme text-primary flex items-center justify-center shrink-0">
            <Gamepad2 size={18} strokeWidth={1.5} />
          </div>
          <div className="min-w-0">
            <h3 className="text-base font-semibold text-theme">
              Table games &amp; entertainment
            </h3>
            <p className="text-xs text-secondary mt-0.5">
              Manage interactive games shown to guests while their order is prepared.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={resetDefaultGames}
            className="h-8 px-3 rounded-lg text-xs font-medium whitespace-nowrap text-secondary hover:text-theme bg-surface border border-theme hover:bg-surface-raised inline-flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Reset to default questions & dares"
          >
            <RotateCcw size={13} strokeWidth={1.5} />
            <span>Reset defaults</span>
          </button>

          <button
            type="button"
            onClick={() => toggleTableGamesMaster()}
            className={`h-8 px-3.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer border ${
              games.enabled
                ? "bg-[#16a34a] border-[#15803d] text-white hover:bg-[#15803d]"
                : "bg-surface border-theme text-secondary hover:bg-surface-raised hover:text-theme"
            }`}
          >
            {games.enabled ? "Hub enabled" : "Hub paused"}
          </button>
        </div>
      </div>

      {/* Subtab Switcher for 3 Games */}
      <div className="flex items-center gap-2 border-b border-theme pb-3 overflow-x-auto scrollbar-none">
        <button
          type="button"
          onClick={() => setActiveGameSubtab("trivia")}
          className={`shrink-0 whitespace-nowrap inline-flex items-center gap-2 h-9 px-3.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
            activeGameSubtab === "trivia"
              ? "bg-primary text-white border-primary"
              : "bg-surface text-secondary border-theme hover:text-theme hover:bg-surface-raised"
          }`}
        >
          <Trophy size={14} strokeWidth={1.5} />
          <span>Foodie trivia</span>
          <span
            className={`text-[11px] font-mono-tabular px-1.5 py-0.5 rounded-md ${
              activeGameSubtab === "trivia" ? "bg-white/20 text-white" : "bg-surface-raised text-secondary"
            }`}
          >
            {(games.trivia?.questions || []).length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveGameSubtab("dareSpin")}
          className={`shrink-0 whitespace-nowrap inline-flex items-center gap-2 h-9 px-3.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
            activeGameSubtab === "dareSpin"
              ? "bg-primary text-white border-primary"
              : "bg-surface text-secondary border-theme hover:text-theme hover:bg-surface-raised"
          }`}
        >
          <Flame size={14} strokeWidth={1.5} />
          <span>Dare &amp; spin</span>
          <span
            className={`text-[11px] font-mono-tabular px-1.5 py-0.5 rounded-md ${
              activeGameSubtab === "dareSpin" ? "bg-white/20 text-white" : "bg-surface-raised text-secondary"
            }`}
          >
            {(games.dareSpin?.dares || []).length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveGameSubtab("ticTacToe")}
          className={`shrink-0 whitespace-nowrap inline-flex items-center gap-2 h-9 px-3.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
            activeGameSubtab === "ticTacToe"
              ? "bg-primary text-white border-primary"
              : "bg-surface text-secondary border-theme hover:text-theme hover:bg-surface-raised"
          }`}
        >
          <Dices size={14} strokeWidth={1.5} />
          <span>Tic-tac-toe</span>
          <span
            className={`text-[11px] font-medium px-1.5 py-0.5 rounded-md ${
              activeGameSubtab === "ticTacToe" ? "bg-white/20 text-white" : "bg-surface-raised text-secondary"
            }`}
          >
            {games.ticTacToe?.mode === "bot" ? "vs Bot" : "2-Player"}
          </span>
        </button>
      </div>

      {/* TAB 1: FOODIE TRIVIA SHOWDOWN */}
      {activeGameSubtab === "trivia" && (
        <div className="space-y-6">
          {/* Controls Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-sm font-semibold text-theme">
                  Foodie Trivia Showdown
                </h4>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-surface-raised border border-theme text-secondary">
                  {games.trivia?.status || "Active"}
                </span>
              </div>
              <p className="text-xs text-secondary mt-0.5">
                Multiplayer quiz covering world cuisines, ingredients, and culinary facts.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <select
                value={games.trivia?.status || "Active"}
                onChange={(e) => updateGameField("trivia", "status", e.target.value)}
                className="h-8 px-2.5 text-xs rounded-lg border border-theme bg-surface text-theme font-medium focus:outline-none focus:border-primary"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>

              <div className="inline-flex items-center gap-1.5 h-8 bg-surface border border-theme px-2.5 rounded-lg text-xs text-theme shrink-0">
                <Clock size={13} strokeWidth={1.5} className="text-secondary shrink-0" />
                <select
                  value={games.trivia?.timerSeconds || 15}
                  onChange={(e) => updateGameField("trivia", "timerSeconds", Number(e.target.value))}
                  className="bg-transparent text-xs text-theme font-medium focus:outline-none cursor-pointer"
                >
                  <option value={10}>10s / question</option>
                  <option value={15}>15s / question</option>
                  <option value={20}>20s / question</option>
                  <option value={30}>30s / question</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => toggleGameEnabled("trivia")}
                className={`h-8 px-3 rounded-lg text-xs font-medium whitespace-nowrap border transition-colors cursor-pointer shrink-0 ${
                  games.trivia?.enabled
                    ? "bg-[#16a34a] border-[#15803d] text-white"
                    : "bg-surface border-theme text-secondary hover:text-theme"
                }`}
              >
                {games.trivia?.enabled ? "Enabled" : "Disabled"}
              </button>
            </div>
          </div>

          {/* Add Question Form */}
          <div className="pt-5 border-t border-theme space-y-3">
            <h5 className="text-sm font-semibold text-theme flex items-center gap-1.5">
              <Plus size={14} strokeWidth={1.5} className="text-primary" />
              Add custom trivia question
            </h5>

            <form onSubmit={handleCreateQuestion} className="space-y-3">
              <div>
                <FieldCounterLabel
                  htmlFor="trivia-question-input"
                  label="Question"
                  required
                  count={newQuestionText.length}
                  max={PORTAL_LIMITS.TRIVIA_QUESTION}
                  hasError={Boolean(questionError)}
                />
                <input
                  id="trivia-question-input"
                  type="text"
                  maxLength={PORTAL_LIMITS.TRIVIA_QUESTION}
                  value={newQuestionText}
                  onChange={(e) => {
                    setTriviaTouched((prev) => ({ ...prev, question: true }));
                    setNewQuestionText(e.target.value.slice(0, PORTAL_LIMITS.TRIVIA_QUESTION));
                  }}
                  onBlur={() => setTriviaTouched((prev) => ({ ...prev, question: true }))}
                  placeholder="e.g. Which country is the birthplace of croissants?"
                  className={`w-full px-3 py-2 text-sm rounded-lg border bg-surface text-theme placeholder:text-secondary focus:outline-none focus:ring-2 ${
                    questionError ? "border-red-400 focus:border-red-500 focus:ring-red-100" : "border-theme focus:border-[var(--color-primary)] focus:ring-[var(--color-primary-light)]"
                  }`}
                />
                {questionError && <p className="text-xs text-red-500 mt-1">{questionError}</p>}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {newOptions.map((opt, idx) => (
                  <div key={idx} className="space-y-1">
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="correctOption"
                        checked={newCorrectIndex === idx}
                        onChange={() => setNewCorrectIndex(idx)}
                        style={{ accentColor: "var(--color-primary)" }}
                        className="cursor-pointer shrink-0"
                        title="Select as correct answer"
                      />
                      <input
                        type="text"
                        maxLength={PORTAL_LIMITS.TRIVIA_OPTION}
                        value={opt}
                        onChange={(e) => {
                          setTriviaTouched((prev) => ({ ...prev, options: true }));
                          const copy = [...newOptions];
                          copy[idx] = e.target.value.slice(0, PORTAL_LIMITS.TRIVIA_OPTION);
                          setNewOptions(copy);
                        }}
                        placeholder={`Option ${idx + 1}${newCorrectIndex === idx ? " (Correct answer)" : ""}`}
                        className={`flex-1 min-w-0 px-3 py-2 text-sm rounded-lg border text-theme focus:outline-none focus:ring-2 ${
                          optionErrors[idx]
                            ? "border-red-400 bg-surface focus:ring-red-100"
                            : newCorrectIndex === idx
                            ? "border-[#16a34a] bg-emerald-500/5 focus:ring-emerald-100"
                            : "border-theme bg-surface focus:border-[var(--color-primary)] focus:ring-[var(--color-primary-light)]"
                        }`}
                      />
                      <span className="text-[11px] font-mono-tabular text-muted shrink-0">
                        {opt.length}/{PORTAL_LIMITS.TRIVIA_OPTION}
                      </span>
                    </div>
                    {optionErrors[idx] && (
                      <p className="text-xs text-red-500 pl-6">{optionErrors[idx]}</p>
                    )}
                  </div>
                ))}
              </div>

              <div className="space-y-1.5">
                <FieldCounterLabel
                  htmlFor="trivia-explanation-input"
                  label="Fun fact / explanation"
                  optional
                  count={newExplanation.length}
                  max={PORTAL_LIMITS.TRIVIA_EXPLANATION}
                  hasError={Boolean(explanationError)}
                />
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="trivia-explanation-input"
                    type="text"
                    maxLength={PORTAL_LIMITS.TRIVIA_EXPLANATION}
                    value={newExplanation}
                    onChange={(e) => {
                      setTriviaTouched((prev) => ({ ...prev, explanation: true }));
                      setNewExplanation(e.target.value.slice(0, PORTAL_LIMITS.TRIVIA_EXPLANATION));
                    }}
                    placeholder="Shown after answering..."
                    className={`flex-1 px-3 py-2 text-sm rounded-lg border bg-surface text-theme placeholder:text-secondary focus:outline-none focus:ring-2 ${
                      explanationError ? "border-red-400 focus:border-red-500 focus:ring-red-100" : "border-theme focus:border-[var(--color-primary)] focus:ring-[var(--color-primary-light)]"
                    }`}
                  />
                  <Button variant="primary" size="md" type="submit" className="w-full sm:w-auto">
                    <Plus size={14} strokeWidth={1.5} />
                    <span>Save question</span>
                  </Button>
                </div>
                {explanationError && <p className="text-xs text-red-500">{explanationError}</p>}
              </div>
            </form>
          </div>

          {/* Questions List */}
          <div className="pt-5 border-t border-theme space-y-2.5">
            <h5 className="text-sm font-semibold text-theme">
              Configured questions ({(games.trivia?.questions || []).length})
            </h5>

            <div className="divide-y divide-theme-faded border border-theme rounded-xl overflow-hidden max-h-[400px] overflow-y-auto">
              {(games.trivia?.questions || []).map((q, idx) => (
                <div
                  key={q.id || idx}
                  className="p-3.5 bg-surface flex items-start justify-between gap-3"
                >
                  <div className="space-y-2 min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="text-xs font-mono-tabular font-medium text-primary shrink-0">
                        Q{idx + 1}.
                      </span>
                      <p className="text-xs font-medium text-theme leading-snug">
                        {q.question}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 pl-6">
                      {(q.options || []).map((opt, oIdx) => (
                        <span
                          key={oIdx}
                          className={`text-[11px] px-2 py-0.5 rounded-md font-medium border ${
                            oIdx === q.correctIndex
                              ? "bg-emerald-500/10 text-[#16a34a] border-emerald-500/30"
                              : "bg-surface-raised border-theme text-secondary"
                          }`}
                        >
                          {opt} {oIdx === q.correctIndex && "✓"}
                        </span>
                      ))}
                    </div>

                    {q.explanation && (
                      <p className="text-[11px] text-secondary pl-6">
                        Note: {q.explanation}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => deleteTriviaQuestion(q.id)}
                    className="p-1.5 text-secondary hover:text-[#dc2626] rounded-lg hover:bg-red-500/10 transition-colors shrink-0 cursor-pointer"
                    title="Delete question"
                  >
                    <Trash2 size={14} strokeWidth={1.5} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: TABLE DARE & SPIN */}
      {activeGameSubtab === "dareSpin" && (
        <div className="space-y-6">
          {/* Controls Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-sm font-semibold text-theme">
                  Table Dare &amp; Spin Wheel
                </h4>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-surface-raised border border-theme text-secondary">
                  {games.dareSpin?.status || "Active"}
                </span>
              </div>
              <p className="text-xs text-secondary mt-0.5">
                Spinning wheel for table dares, critic challenges, and photo prompts.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <select
                value={games.dareSpin?.status || "Active"}
                onChange={(e) => updateGameField("dareSpin", "status", e.target.value)}
                className="h-8 px-2.5 text-xs rounded-lg border border-theme bg-surface text-theme font-medium focus:outline-none focus:border-primary"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => toggleGameEnabled("dareSpin")}
                className={`h-8 px-3 rounded-lg text-xs font-medium whitespace-nowrap border transition-colors cursor-pointer shrink-0 ${
                  games.dareSpin?.enabled
                    ? "bg-[#16a34a] border-[#15803d] text-white"
                    : "bg-surface border-theme text-secondary hover:text-theme"
                }`}
              >
                {games.dareSpin?.enabled ? "Enabled" : "Disabled"}
              </button>
            </div>
          </div>

          {/* Add Dare Form */}
          <div className="pt-5 border-t border-theme space-y-3">
            <h5 className="text-sm font-semibold text-theme flex items-center gap-1.5">
              <Plus size={14} strokeWidth={1.5} className="text-primary" />
              Add dinner dare
            </h5>

            <form onSubmit={handleCreateDare} className="space-y-2">
              <FieldCounterLabel
                htmlFor="new-dare-input"
                label="Dare challenge"
                required
                count={newDareText.length}
                max={PORTAL_LIMITS.DARE_TEXT}
                hasError={Boolean(dareError)}
              />
              <div className="flex flex-col lg:flex-row gap-2">
                <input
                  id="new-dare-input"
                  type="text"
                  maxLength={PORTAL_LIMITS.DARE_TEXT}
                  value={newDareText}
                  onChange={(e) => {
                    setDareTouched(true);
                    setNewDareText(e.target.value.slice(0, PORTAL_LIMITS.DARE_TEXT));
                  }}
                  onBlur={() => setDareTouched(true)}
                  placeholder="e.g. Compliment the chef or share your favorite food memory..."
                  className={`flex-1 px-3 py-2 text-sm rounded-lg border bg-surface text-theme placeholder:text-secondary focus:outline-none focus:ring-2 ${
                    dareError ? "border-red-400 focus:border-red-500 focus:ring-red-100" : "border-theme focus:border-[var(--color-primary)] focus:ring-[var(--color-primary-light)]"
                  }`}
                />

                <div className="flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <div className="inline-flex items-center gap-1.5 h-9 px-2.5 bg-surface-raised rounded-lg border border-theme">
                    <Palette size={14} strokeWidth={1.5} className="text-secondary shrink-0" />
                    {COLOR_PRESETS.map((col) => (
                      <button
                        key={col}
                        type="button"
                        onClick={() => setNewDareColor(col)}
                        className={`w-4 h-4 rounded-full transition-transform cursor-pointer shrink-0 ${
                          newDareColor === col ? "scale-125 ring-2 ring-primary ring-offset-1" : "opacity-80 hover:opacity-100"
                        }`}
                        style={{ backgroundColor: col }}
                      />
                    ))}
                  </div>

                  <Button variant="primary" size="md" type="submit" className="flex-1 sm:flex-initial">
                    <Plus size={14} strokeWidth={1.5} />
                    <span>Add to wheel</span>
                  </Button>
                </div>
              </div>
              {dareError && <p className="text-xs text-red-500">{dareError}</p>}
            </form>
          </div>

          {/* Dares List */}
          <div className="pt-5 border-t border-theme space-y-2.5">
            <h5 className="text-sm font-semibold text-theme">
              Wheel segments ({(games.dareSpin?.dares || []).length})
            </h5>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[380px] overflow-y-auto pr-1">
              {(games.dareSpin?.dares || []).map((dare, idx) => (
                <div
                  key={dare.id || idx}
                  className="px-3.5 py-2.5 rounded-xl border border-theme bg-surface flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: dare.color || "#EF4444" }}
                    />
                    <p className="text-xs font-medium text-theme line-clamp-2">
                      {dare.text}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => deleteDare(dare.id)}
                    className="p-1.5 text-secondary hover:text-[#dc2626] rounded-lg hover:bg-red-500/10 transition-colors shrink-0 cursor-pointer"
                    title="Delete dare"
                  >
                    <Trash2 size={14} strokeWidth={1.5} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: TABLE TIC-TAC-TOE */}
      {activeGameSubtab === "ticTacToe" && (
        <div className="space-y-6">
          {/* Controls Header */}
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h4 className="text-sm font-semibold text-theme">
                  Table Tic-Tac-Toe
                </h4>
                <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-surface-raised border border-theme text-secondary">
                  {games.ticTacToe?.status || "Active"}
                </span>
              </div>
              <p className="text-xs text-secondary mt-0.5">
                Food-themed 3x3 showdown for quick rounds between courses.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <select
                value={games.ticTacToe?.status || "Active"}
                onChange={(e) => updateGameField("ticTacToe", "status", e.target.value)}
                className="h-8 px-2.5 text-xs rounded-lg border border-theme bg-surface text-theme font-medium focus:outline-none focus:border-primary"
              >
                {STATUS_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => toggleGameEnabled("ticTacToe")}
                className={`h-8 px-3 rounded-lg text-xs font-medium whitespace-nowrap border transition-colors cursor-pointer shrink-0 ${
                  games.ticTacToe?.enabled
                    ? "bg-[#16a34a] border-[#15803d] text-white"
                    : "bg-surface border-theme text-secondary hover:text-theme"
                }`}
              >
                {games.ticTacToe?.enabled ? "Enabled" : "Disabled"}
              </button>
            </div>
          </div>

          {/* Gameplay Mode Selection */}
          <div className="pt-5 border-t border-theme space-y-3">
            <h5 className="text-sm font-semibold text-theme">
              Default match mode
            </h5>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div
                onClick={() => updateGameField("ticTacToe", "mode", "pvp")}
                className={`p-3.5 rounded-xl border cursor-pointer transition-colors ${
                  games.ticTacToe?.mode === "pvp"
                    ? "border-primary bg-primary-light/15"
                    : "border-theme bg-surface hover:border-theme-strong"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-surface-raised border border-theme text-primary flex items-center justify-center shrink-0">
                    <Users size={15} strokeWidth={1.5} />
                  </div>
                  <div className="min-w-0">
                    <h6 className="text-xs font-semibold text-theme">
                      Pass &amp; play (2 table guests)
                    </h6>
                    <p className="text-[11px] text-secondary mt-0.5 leading-relaxed">
                      Players pass the phone back and forth on their table. Guests can switch modes in-game.
                    </p>
                  </div>
                </div>
              </div>

              <div
                onClick={() => updateGameField("ticTacToe", "mode", "bot")}
                className={`p-3.5 rounded-xl border cursor-pointer transition-colors ${
                  games.ticTacToe?.mode === "bot"
                    ? "border-primary bg-primary-light/15"
                    : "border-theme bg-surface hover:border-theme-strong"
                }`}
              >
                <div className="flex items-start gap-2.5">
                  <div className="w-8 h-8 rounded-lg bg-surface-raised border border-theme text-primary flex items-center justify-center shrink-0">
                    <Bot size={15} strokeWidth={1.5} />
                  </div>
                  <div className="min-w-0">
                    <h6 className="text-xs font-semibold text-theme">
                      Play vs Chef Bot (AI)
                    </h6>
                    <p className="text-[11px] text-secondary mt-0.5 leading-relaxed">
                      Solo diners can play against the automated Chef Bot opponent.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
