import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useMutation } from '@tanstack/react-query';
import { Bot, Send, ShieldCheck, Sparkles, User } from 'lucide-react';
import { askPulseAI } from '../services/api';
import { extractErrorMessage, formatTimestamp } from '../utils/format';

const SUGGESTED_QUESTIONS = [
  'What is happening in the crypto market today?',
  'Which assets show unusual trading volume or activity?',
  'Compare BTC and ETH market performance right now.',
  'Explain why the top flagged assets were detected by PulseDetect.',
  'What are the major market risks visible in this dataset?',
];

export function PulseAIPage() {
  const [searchParams] = useSearchParams();
  const initialSymbol = searchParams.get('symbol') || '';

  const [question, setQuestion] = useState(
    initialSymbol ? `Analyze ${initialSymbol.toUpperCase()} using current market data and PulseDetect signals.` : ''
  );
  const [focusSymbol, setFocusSymbol] = useState(initialSymbol.toUpperCase());
  const [messages, setMessages] = useState([]);

  useEffect(() => {
    const sym = searchParams.get('symbol');
    if (sym) {
      setFocusSymbol(sym.toUpperCase());
    }
  }, [searchParams]);

  const researchMutation = useMutation({
    mutationFn: ({ q, sym }) =>
      askPulseAI({
        question: q,
        focusSymbol: sym ? sym.trim().toUpperCase() : undefined,
      }),
    onSuccess: (res, variables) => {
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now(),
          role: 'assistant',
          content: res.data.answer,
          model: res.data.model,
          groundedAt: res.data.groundedAt,
          usedFallback: res.data.usedFallback,
          question: variables.q,
        },
      ]);
    },
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = question.trim();
    if (trimmed.length < 3 || researchMutation.isPending) return;

    setMessages((prev) => [
      ...prev,
      { id: Date.now() - 1, role: 'user', content: trimmed, focusSymbol },
    ]);
    researchMutation.mutate({ q: trimmed, sym: focusSymbol });
    setQuestion('');
  };

  const handleQuickPrompt = (promptText) => {
    if (researchMutation.isPending) return;
    setMessages((prev) => [
      ...prev,
      { id: Date.now() - 1, role: 'user', content: promptText, focusSymbol },
    ]);
    researchMutation.mutate({ q: promptText, sym: focusSymbol });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-extrabold text-[#0F172A]">
            PulseAI — Grounded Market Research Assistant
          </h1>
          <p className="mt-1 text-sm text-[#64748B]">
            Ask questions about live CoinMarketCap data and PulseDetect ML findings. Responses separate observed facts from interpretation.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800">
          <ShieldCheck className="h-3.5 w-3.5" />
          Data-Grounded Mode
        </div>
      </div>

      {/* Suggested Prompts */}
      <div className="rounded-xl border border-[#E2E8F0] bg-white p-4">
        <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
          Suggested Research Prompts
        </p>
        <div className="flex flex-wrap gap-2">
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              disabled={researchMutation.isPending}
              onClick={() => handleQuickPrompt(q)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#0F172A] hover:border-[#2563EB] hover:bg-blue-50/50 disabled:opacity-50"
            >
              <Sparkles className="h-3 w-3 text-[#2563EB]" />
              {q}
            </button>
          ))}
        </div>
      </div>

      {/* Conversation Thread */}
      <div className="space-y-4">
        {messages.length === 0 && (
          <div className="rounded-xl border border-dashed border-[#E2E8F0] bg-white p-8 text-center">
            <Bot className="mx-auto h-8 w-8 text-[#2563EB]" />
            <p className="mt-2 font-heading text-base font-bold text-[#0F172A]">
              Ready to analyze live market data
            </p>
            <p className="mx-auto mt-1 max-w-lg text-sm text-[#64748B]">
              Click a suggested prompt above or type your own question below. PulseAI retrieves live
              CoinMarketCap metrics and PulseDetect anomaly scores before answering.
            </p>
          </div>
        )}

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`rounded-xl border p-4 ${
              msg.role === 'user'
                ? 'border-blue-200 bg-blue-50/50'
                : 'border-[#E2E8F0] bg-white'
            }`}
          >
            <div className="mb-2 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2 font-semibold text-[#0F172A]">
                {msg.role === 'user' ? (
                  <>
                    <User className="h-4 w-4 text-[#2563EB]" />
                    <span>You</span>
                    {msg.focusSymbol && (
                      <span className="rounded bg-blue-100 px-1.5 py-0.5 font-mono text-[10px] text-[#2563EB]">
                        Focus: {msg.focusSymbol}
                      </span>
                    )}
                  </>
                ) : (
                  <>
                    <Bot className="h-4 w-4 text-[#06B6D4]" />
                    <span>PulseAI</span>
                  </>
                )}
              </div>
              {msg.groundedAt && (
                <span className="text-[11px] text-[#64748B]">
                  Data retrieved: {formatTimestamp(msg.groundedAt)} • {msg.model}
                </span>
              )}
            </div>
            <div className="whitespace-pre-wrap text-sm leading-relaxed text-[#0F172A]">
              {msg.content}
            </div>
          </div>
        ))}

        {researchMutation.isPending && (
          <div className="rounded-xl border border-[#E2E8F0] bg-white p-4 text-sm text-[#64748B] animate-pulse">
            Retrieving live CoinMarketCap metrics &amp; PulseDetect signals, then synthesizing research...
          </div>
        )}

        {researchMutation.isError && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
            {extractErrorMessage(researchMutation.error)}
          </div>
        )}
      </div>

      {/* Input Form */}
      <form
        onSubmit={handleSubmit}
        className="rounded-xl border border-[#E2E8F0] bg-white p-4 space-y-3"
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={focusSymbol}
            onChange={(e) => setFocusSymbol(e.target.value.toUpperCase())}
            placeholder="Focus symbol (optional, e.g. BTC)"
            className="sm:w-52 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 font-mono text-sm focus:border-[#2563EB] focus:bg-white focus:outline-none"
          />
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask PulseAI about market conditions, liquidity, or anomalies..."
            maxLength={800}
            className="flex-1 rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-sm focus:border-[#2563EB] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={researchMutation.isPending || question.trim().length < 3}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#2563EB] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            <Send className="h-3.5 w-3.5" />
            Ask PulseAI
          </button>
        </div>
        <p className="text-[11px] text-[#64748B]">
          Informational market research only. PulseAI never invents prices or guarantees future performance.
        </p>
      </form>
    </div>
  );
}
