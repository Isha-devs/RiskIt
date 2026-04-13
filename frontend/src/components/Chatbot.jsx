import React, { useState, useRef, useEffect } from 'react';
import { MessageSquare, X, Send, Bot, User } from 'lucide-react';
import axios from 'axios';

const GROQ_API_KEY = process.env.REACT_APP_GROQ_API_KEY;

const Chatbot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    { sender: 'bot', text: "Hello! I'm your RISKIT AI Assistant. Ask me to explain financial terms or how our ML model calculates risks and profits." }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const endOfMessagesRef = useRef(null);

  useEffect(() => {
    endOfMessagesRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isTyping, isOpen]);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim()) return;

    const userMsg = input.trim();
    const newMessages = [...messages, { sender: 'user', text: userMsg }];
    setMessages(newMessages);
    setInput('');
    setIsTyping(true);

    try {
      // Build chronological conversation context for memory
      const groqMessages = [
        { 
            role: "system", 
            content: "You are the RISKIT AI Financial Assistant. You are an expert in risk analysis, machine learning models, drawdowns, and stock market dynamics. CRITICAL INSTRUCTION: You MUST strictly limit your answers to finance, investing, the economy, or the RISKIT platform. If a user asks a question entirely unrelated to finance, you MUST politely refuse to answer and redirect them to ask a finance-related question." 
        },
        ...messages.map(m => ({  
            role: m.sender === 'user' ? 'user' : 'assistant', 
            content: m.text 
        })),
        { role: "user", content: userMsg }
      ];

      const response = await axios.post(
        "https://api.groq.com/openai/v1/chat/completions",
        {
          model: "llama-3.1-8b-instant", // Highly efficient Llama 3.1 node natively supported by Groq
          messages: groqMessages,
          temperature: 0.7,
          max_tokens: 500
        },
        {
          headers: {
            "Authorization": `Bearer ${GROQ_API_KEY}`,
            "Content-Type": "application/json"
          }
        }
      );

      const botResponse = response.data.choices[0].message.content;
      setMessages(prev => [...prev, { sender: 'bot', text: botResponse }]);
    } catch (error) {
      console.error("Groq API Error:", error);
      setMessages(prev => [...prev, { 
          sender: 'bot', 
          text: "My neural link is currently fluctuating. Please check Groq API availability or network connections." 
      }]);
    } finally {
      setIsTyping(false);
    }
  };

  return (
    <>
      {/* Floating Chat Button */}
      <button
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-4 right-4 sm:bottom-6 sm:right-6 p-3 sm:p-4 rounded-full bg-gradient-to-r from-indigo-600 to-blue-600 shadow-[0_0_20px_rgba(79,70,229,0.5)] text-white hover:scale-110 active:scale-95 transition-all z-40 ${isOpen ? 'scale-0 opacity-0' : 'scale-100 opacity-100'}`}
      >
        <MessageSquare size={24} className="sm:hidden" />
        <MessageSquare size={28} className="hidden sm:block" />
      </button>

      {/* Chat Window */}
      <div className={`fixed bottom-0 right-0 left-0 sm:bottom-6 sm:right-6 sm:left-auto w-full sm:w-96 h-[85vh] sm:h-[500px] sm:max-h-[80vh] flex flex-col bg-slate-900 border-t sm:border border-slate-700/60 shadow-2xl sm:rounded-2xl rounded-t-2xl overflow-hidden z-50 transition-all duration-300 transform origin-bottom-right ${isOpen ? 'scale-100 opacity-100 translate-y-0' : 'scale-100 sm:scale-50 translate-y-full sm:translate-y-0 opacity-0 pointer-events-none'}`}>
        
        {/* Header */}
        <div className="bg-slate-800 p-4 border-b border-slate-700 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="bg-indigo-500/20 p-2 rounded-full border border-indigo-500/50">
              <Bot size={20} className="text-indigo-400" />
            </div>
            <div>
              <h3 className="font-bold text-slate-200">RISKIT Assistant</h3>
              <p className="text-xs text-green-400 flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-green-500 inline-block"></span> Online
              </p>
            </div>
          </div>
          <button onClick={() => setIsOpen(false)} className="text-slate-400 hover:text-white transition-colors p-1">
            <X size={20} />
          </button>
        </div>

        {/* Message Area */}
        <div className="flex-grow p-4 overflow-y-auto bg-slate-900/50 flex flex-col gap-4">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[85%] rounded-2xl p-3 text-sm leading-relaxed ${
                msg.sender === 'user' 
                ? 'bg-blue-600 text-white rounded-tr-sm' 
                : 'bg-slate-800 border border-slate-700 text-slate-200 rounded-tl-sm'
              }`}>
                {msg.text}
              </div>
            </div>
          ))}
          
          {isTyping && (
            <div className="flex justify-start">
              <div className="max-w-[85%] rounded-2xl p-4 bg-slate-800 border border-slate-700 rounded-tl-sm flex gap-1.5 items-center">
                <span className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                <span className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                <span className="w-2 h-2 bg-slate-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
              </div>
            </div>
          )}
          <div ref={endOfMessagesRef}></div>
        </div>

        {/* Input Area */}
        <div className="bg-slate-800 p-3 border-t border-slate-700">
          <form onSubmit={handleSend} className="relative flex items-center">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about terms or calculations..."
              className="w-full bg-slate-900 border border-slate-700 rounded-full pl-4 pr-12 py-3 text-sm text-white focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all placeholder:text-slate-500"
            />
            <button 
              type="submit"
              disabled={!input.trim()}
              className="absolute right-1.5 p-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-full transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Send size={16} className="ml-0.5" />
            </button>
          </form>
        </div>
      </div>
    </>
  );
};

export default Chatbot;
