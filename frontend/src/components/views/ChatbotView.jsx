import React, { useState } from 'react';
import { Send, Bot, User, Sparkles, HelpCircle, ArrowRight, CornerDownLeft, TrendingUp, TrendingDown, Target, DollarSign, Zap } from 'lucide-react';
import { chatbotKnowledge } from '../../data/mockData';
import { API_BASE_URL } from '../../config';
import { authHeaders } from '../../api/tokenStorage';

function getInitials(name) {
  return (
    (name || '')
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join('') || 'U'
  );
}

export default function ChatbotView({ currentUser }) {
  const userFirstName = currentUser?.firstName || currentUser?.name?.split(/\s+/)[0] || 'there';
  const userInitials = getInitials(currentUser?.name);

  const [messages, setMessages] = useState([
    {
      id: 1,
      sender: 'assistant',
      text: `Hello ${userFirstName}! I am your Provider Network Assistant. I can help you model What-If scenarios, evaluate cost savings, analyze drive-time access compliance, and assess provider modifications.`,
      metrics: null,
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);

  const handleSend = async (userQuery) => {
    const textToSend = userQuery || inputText;
    if (!textToSend.trim()) return;

    // Add user message
    const newMsgId = Date.now();
    const userMsg = { id: newMsgId, sender: 'user', text: textToSend };
    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsTyping(true);

    try {
      // Call real backend API
      const response = await fetch(`${API_BASE_URL}/ai/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders() },
        body: JSON.stringify({ message: textToSend }),
      });

      const data = await response.json();

      const responseMsg = {
        id: newMsgId + 1,
        sender: 'assistant',
        text: data.response || 'Unable to process request.',
        responseType: data.responseType,
        data: data.data,
        followUps: data.followUps,
      };

      setMessages((prev) => [...prev, responseMsg]);
    } catch (error) {
      console.error('Chat error:', error);
      const errorMsg = {
        id: newMsgId + 1,
        sender: 'assistant',
        text: 'Sorry, I encountered an error. Please check if the backend is running.',
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  const quickPrompts = [
    "What are the top 3 network gaps?",
    "Which providers should we review?",
    "Why is access compliance low in Texas?",
    "Which providers have poor quality but high utilization?",
    "Where can we reduce network cost?",
    "What happens if we add providers to the largest gap area?",
  ];

  const hasConversation = messages.length > 1;

  return (
    <div className="page-full-width h-[calc(100vh-140px)] flex flex-col">
      {/* Slim header */}
      <div className="flex items-center justify-between pb-4 shrink-0">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center">
            <Bot className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900 leading-tight">
              Provider Network Assistant
            </h2>
            <p className="text-[11px] text-slate-400">Qwen3 · LangGraph · Live PostgreSQL data</p>
          </div>
        </div>

        <span className="text-xs font-bold text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200 flex items-center gap-1.5">
          <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          Online
        </span>
      </div>

      {/* Scrollable message column */}
      <div className="flex-1 overflow-y-auto">
        <div className="max-w-3xl mx-auto px-2 py-4 space-y-6">
          {!hasConversation && (
            <div className="py-8 text-center space-y-6">
              <div className="w-12 h-12 rounded-full bg-slate-900 text-white flex items-center justify-center mx-auto">
                <Bot className="w-6 h-6" />
              </div>
              <p className="text-slate-500 text-sm max-w-md mx-auto leading-relaxed">
                {messages[0].text}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-left max-w-xl mx-auto">
                {quickPrompts.map((prompt, idx) => (
                  <button
                    key={idx}
                    onClick={() => handleSend(prompt)}
                    className="text-xs font-medium bg-white hover:bg-slate-50 text-slate-700 hover:border-slate-300 border border-slate-200 px-4 py-3 rounded-2xl shadow-xs transition-all text-left flex items-center justify-between gap-2"
                  >
                    <span>{prompt}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.slice(1).map((msg, idx, arr) => (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${msg.sender === 'user' ? 'justify-end' : ''}`}
            >
              {msg.sender === 'assistant' && (
                <div className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center shrink-0 mt-0.5">
                  <Bot className="w-3.5 h-3.5" />
                </div>
              )}

              <div
                className={
                  msg.sender === 'user'
                    ? 'max-w-[75%] bg-slate-100 text-slate-900 rounded-2xl rounded-tr-sm px-4 py-2.5 text-sm'
                    : 'max-w-[85%] text-slate-800 text-sm space-y-3'
                }
              >
                {msg.sender === 'assistant' && msg.responseType === 'network_overview' && msg.data && (
                  <div className="space-y-3">
                    <h4 className="font-bold text-slate-900">Network Overview</h4>
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                      <div className="bg-white p-3 rounded-lg border border-slate-200">
                        <div className="text-[10px] text-slate-500 font-semibold">Total Providers</div>
                        <div className="text-lg font-bold text-slate-900 mt-1">{(msg.data.totalProviders / 1000).toFixed(0)}K</div>
                      </div>
                      <div className="bg-white p-3 rounded-lg border border-slate-200">
                        <div className="text-[10px] text-blue-600 font-semibold">30-Min Access</div>
                        <div className="text-lg font-bold text-blue-700 mt-1">{msg.data.access30min}%</div>
                      </div>
                      <div className="bg-white p-3 rounded-lg border border-slate-200">
                        <div className="text-[10px] text-purple-600 font-semibold">Avg Quality</div>
                        <div className="text-lg font-bold text-purple-700 mt-1">{msg.data.avgQuality}/5</div>
                      </div>
                      <div className="bg-white p-3 rounded-lg border border-slate-200">
                        <div className="text-[10px] text-red-600 font-semibold">Access Gaps</div>
                        <div className="text-lg font-bold text-red-700 mt-1">{(msg.data.gapCount / 1000).toFixed(1)}K</div>
                      </div>
                    </div>
                    <div className="text-sm text-slate-600 pt-2">
                      Top states: {msg.data.topStates?.slice(0, 3).map(s => `${s.state} (${s.providers})`).join(', ')}
                    </div>
                  </div>
                )}

                {msg.sender === 'assistant' && msg.responseType === 'what_if_scenario' && msg.data && (
                  <div className="space-y-3">
                    <h4 className="font-bold text-slate-900">Impact Comparison</h4>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-white p-3 rounded-lg border border-slate-200">
                        <div className="text-[10px] text-slate-600 font-bold mb-2">CURRENT</div>
                        <div className="space-y-1 text-[11px]">
                          <div className="flex justify-between"><span>Providers:</span><span className="font-bold">{(msg.data.current.providers / 1000).toFixed(0)}K</span></div>
                          <div className="flex justify-between"><span>Cost:</span><span className="font-bold">${msg.data.current.cost.toFixed(1)}M</span></div>
                          <div className="flex justify-between"><span>Access:</span><span className="font-bold">{msg.data.current.access.toFixed(1)}%</span></div>
                          <div className="flex justify-between"><span>Quality:</span><span className="font-bold">{msg.data.current.quality.toFixed(1)}/5</span></div>
                          <div className="flex justify-between"><span>Gaps:</span><span className="font-bold">{msg.data.current.gaps}</span></div>
                        </div>
                      </div>
                      <div className="bg-blue-50 p-3 rounded-lg border border-blue-200">
                        <div className="text-[10px] text-blue-700 font-bold mb-2">RECOMMENDED</div>
                        <div className="space-y-1 text-[11px]">
                          <div className="flex justify-between"><span>Providers:</span><span className="font-bold">{(msg.data.recommended.providers / 1000).toFixed(0)}K</span></div>
                          <div className="flex justify-between"><span>Cost:</span><span className="font-bold">${msg.data.recommended.cost.toFixed(1)}M</span></div>
                          <div className="flex justify-between"><span>Access:</span><span className="font-bold">{msg.data.recommended.access.toFixed(1)}%</span></div>
                          <div className="flex justify-between"><span>Quality:</span><span className="font-bold">{msg.data.recommended.quality.toFixed(1)}/5</span></div>
                          <div className="flex justify-between"><span>Gaps:</span><span className="font-bold">{msg.data.recommended.gaps}</span></div>
                        </div>
                      </div>
                    </div>
                    <div className="bg-blue-100 p-2 rounded-lg text-blue-900 text-[11px]">
                      Timeline: {msg.data.timeline} | Impact: +{msg.data.impact.providersNeeded} providers needed, ${msg.data.impact.costIncrease}M cost increase
                    </div>
                    <div className="flex gap-2 pt-2">
                      <button className="text-[11px] bg-blue-100 text-blue-700 hover:bg-blue-200 px-2.5 py-1.5 rounded-lg font-semibold transition">
                        Run Optimizer
                      </button>
                      <button className="text-[11px] bg-slate-200 text-slate-700 hover:bg-slate-300 px-2.5 py-1.5 rounded-lg font-semibold transition">
                        View Map
                      </button>
                    </div>
                  </div>
                )}

                {msg.sender === 'assistant' && msg.responseType === 'cost_analysis' && msg.data && (
                  <div className="space-y-3">
                    <h4 className="font-bold text-slate-900">Cost Analysis</h4>
                    <div className="grid grid-cols-2 gap-2">
                      <div className="bg-white p-3 rounded-lg border border-slate-200">
                        <div className="text-[10px] text-slate-600 font-bold mb-2">CURRENT COST</div>
                        <div className="space-y-2 text-[11px]">
                          <div className="flex justify-between"><span>Total:</span><span className="font-bold">${msg.data.current.totalCost}M/year</span></div>
                          <div className="flex justify-between"><span>Per Service:</span><span className="font-bold">${msg.data.current.perService}</span></div>
                          <div className="flex justify-between"><span>Per Provider:</span><span className="font-bold">${msg.data.current.perProvider}K</span></div>
                        </div>
                      </div>
                      <div className="bg-emerald-50 p-3 rounded-lg border border-emerald-200">
                        <div className="text-[10px] text-emerald-700 font-bold mb-2">OPTIMIZED COST</div>
                        <div className="space-y-2 text-[11px]">
                          <div className="flex justify-between"><span>Total:</span><span className="font-bold">${msg.data.optimized.totalCost}M/year</span></div>
                          <div className="flex justify-between"><span>Per Service:</span><span className="font-bold">${msg.data.optimized.perService}</span></div>
                          <div className="flex justify-between"><span>Per Provider:</span><span className="font-bold">${msg.data.optimized.perProvider}K</span></div>
                        </div>
                      </div>
                    </div>
                    <div className="bg-emerald-100 p-3 rounded-lg border border-emerald-300">
                      <div className="text-emerald-900">
                        <div className="font-bold text-lg">${msg.data.savings.amount}M Savings</div>
                        <div className="text-[11px] mt-1">{msg.data.savings.percentage}% reduction - {msg.data.savings.note}</div>
                      </div>
                    </div>
                  </div>
                )}

                {msg.sender === 'assistant' && msg.responseType === 'ranked_list' && msg.data && (
                  <div className="space-y-3">
                    <h4 className="font-bold text-slate-900">{msg.data.title}</h4>
                    <div className="overflow-x-auto rounded-lg border border-slate-200">
                      <table className="min-w-full text-[11px]">
                        <thead className="bg-slate-100">
                          <tr>
                            {msg.data.columns.map((col, i) => (
                              <th key={i} className="text-left font-bold text-slate-600 px-3 py-2 whitespace-nowrap">
                                {col}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="bg-white">
                          {msg.data.rows.map((row, ri) => (
                            <tr key={ri} className={ri % 2 === 1 ? 'bg-slate-50' : ''}>
                              {row.map((cell, ci) => (
                                <td key={ci} className="px-3 py-2 text-slate-700 whitespace-nowrap">
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {msg.data.insight && (
                      <div className="bg-blue-50 p-2.5 rounded-lg text-blue-900 text-[11px] border border-blue-200">
                        {msg.data.insight}
                      </div>
                    )}
                  </div>
                )}

                {msg.sender === 'assistant' && (!msg.responseType || msg.responseType === 'general') && (
                  <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                )}

                {msg.sender === 'user' && (
                  <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                )}

                {/* Suggested next questions — only on the latest answer, so
                    older messages don't leave stale prompts scattered around. */}
                {msg.sender === 'assistant' &&
                  idx === arr.length - 1 &&
                  !isTyping &&
                  msg.followUps?.length > 0 && (
                    <div className="pt-3 space-y-1.5">
                      <p className="text-[11px] font-semibold text-slate-400">Suggested next</p>
                      <div className="flex flex-wrap gap-2">
                        {msg.followUps.map((q, i) => (
                          <button
                            key={i}
                            onClick={() => handleSend(q)}
                            className="text-xs text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 px-3 py-1.5 rounded-full transition-colors"
                          >
                            {q}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
              </div>
            </div>
          ))}

          {isTyping && (
            <div className="flex items-start gap-3">
              <div className="w-7 h-7 rounded-full bg-slate-900 text-white flex items-center justify-center shrink-0">
                <Bot className="w-3.5 h-3.5" />
              </div>
              <div className="flex items-center gap-1 pt-3">
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.3s]"></span>
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:-0.15s]"></span>
                <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce"></span>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Input bar */}
      <div className="shrink-0 pt-3">
        <div className="max-w-3xl mx-auto px-2 pb-1">
          <div className="flex items-center gap-2 bg-white border border-slate-300 rounded-3xl pl-4 pr-1.5 py-1.5 shadow-xs focus-within:border-slate-400 focus-within:ring-2 focus-within:ring-slate-200 transition-all">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Ask about your provider network..."
              className="flex-1 bg-transparent text-sm text-slate-800 placeholder-slate-400 focus:outline-hidden"
            />
            <button
              onClick={() => handleSend()}
              disabled={!inputText.trim()}
              className="w-8 h-8 rounded-full bg-slate-900 hover:bg-slate-700 disabled:bg-slate-200 disabled:cursor-not-allowed text-white flex items-center justify-center shrink-0 transition"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-[10px] text-slate-400 text-center mt-2">
            Powered by Qwen3 + LangGraph over live PostgreSQL data · Complex questions may take up to 30s
          </p>
        </div>
      </div>
    </div>
  );
}
