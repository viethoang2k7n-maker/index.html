import React, { useState, useRef, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { GoogleGenAI, Type, Schema, GenerateContentResponse } from "@google/genai";
import ReactMarkdown from 'react-markdown';
import {
  BookOpen, Calendar, MessageCircle, Sparkles, ArrowRight,
  FileText, Loader2, Copy, Check, Upload,
  Clock, Book, Moon, Zap, CalendarCheck,
  Send, Bot, User, RefreshCw, StopCircle,
  GraduationCap, LayoutGrid, MessageSquare
} from 'lucide-react';

// --- TYPES ---
type ViewType = 'home' | 'summarizer' | 'scheduler' | 'chatbot';

interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: Date;
}

interface ScheduleItem {
  time: string;
  activity: string;
  notes: string;
  category: 'study' | 'break' | 'personal' | 'class';
}

interface SchedulePreferences {
  wakeUpTime: string;
  sleepTime: string;
  subjects: string;
  focusLevel: 'relaxed' | 'balanced' | 'intense';
}

// --- SERVICES ---
// Initialize Gemini Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
const MODEL_FLASH = 'gemini-2.5-flash';

const summarizeContent = async (text: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: MODEL_FLASH,
      contents: `Hãy tóm tắt nội dung bài giảng sau đây một cách ngắn gọn, súc tích, tập trung vào các ý chính và định nghĩa quan trọng. Định dạng đầu ra bằng Markdown.\n\nNội dung:\n${text}`,
      config: { systemInstruction: "Bạn là một trợ lý học tập thông minh cho sinh viên đại học." }
    });
    return response.text || "Không thể tạo tóm tắt.";
  } catch (error) {
    console.error("Error summarizing:", error);
    throw error;
  }
};

const generateSchedule = async (prefs: SchedulePreferences): Promise<ScheduleItem[]> => {
  const prompt = `
    Hãy tạo một lịch trình học tập hàng ngày cho sinh viên dựa trên thông tin sau:
    - Thức dậy: ${prefs.wakeUpTime}
    - Đi ngủ: ${prefs.sleepTime}
    - Các môn cần học: ${prefs.subjects}
    - Mức độ tập trung: ${prefs.focusLevel}
    Yêu cầu: Bao gồm thời gian nghỉ ngơi hợp lý. Phân bổ thời gian Pomodoro nếu mức độ là 'intense'. Đảm bảo cân bằng giữa học và sinh hoạt cá nhân.
  `;
  const schema: Schema = {
    type: Type.ARRAY,
    items: {
      type: Type.OBJECT,
      properties: {
        time: { type: Type.STRING, description: "Khoảng thời gian (VD: 07:00 - 08:00)" },
        activity: { type: Type.STRING, description: "Tên hoạt động chính" },
        notes: { type: Type.STRING, description: "Ghi chú chi tiết hoặc lời khuyên" },
        category: { type: Type.STRING, enum: ['study', 'break', 'personal', 'class'], description: "Loại hoạt động" }
      },
      required: ["time", "activity", "notes", "category"],
    },
  };
  try {
    const response = await ai.models.generateContent({
      model: MODEL_FLASH,
      contents: prompt,
      config: { responseMimeType: "application/json", responseSchema: schema }
    });
    return JSON.parse(response.text || "[]") as ScheduleItem[];
  } catch (error) {
    console.error("Error generating schedule:", error);
    throw error;
  }
};

const createChatSession = () => {
  return ai.chats.create({
    model: MODEL_FLASH,
    config: { systemInstruction: "Bạn là SmartStudy Bot, một trợ lý ảo chuyên hỗ trợ sinh viên FPT Polytechnic. Bạn giỏi về lập trình (Java, Python, Web), kỹ năng mềm và quản lý thời gian. Hãy trả lời thân thiện, ngắn gọn và hữu ích." }
  });
};

// --- COMPONENTS ---

const Hero: React.FC<{ onNavigate: (view: ViewType) => void }> = ({ onNavigate }) => {
  return (
    <div className="flex flex-col items-center">
      <section className="w-full bg-gradient-to-br from-blue-600 to-indigo-700 text-white py-20 px-4 rounded-3xl shadow-2xl mb-12 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-blue-400/20 rounded-full -ml-10 -mb-10 blur-2xl"></div>
        <div className="relative z-10 max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-white/20 backdrop-blur-sm px-4 py-1.5 rounded-full text-sm font-medium mb-6 border border-white/20">
            <Sparkles className="w-4 h-4 text-yellow-300" />
            <span>Được hỗ trợ bởi Google Gemini 2.5 Flash</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-bold mb-6 leading-tight tracking-tight">Giải Phóng Tiềm Năng <br/> Của Bạn Cùng AI</h1>
          <p className="text-lg md:text-xl text-blue-100 mb-10 max-w-2xl mx-auto">Ứng dụng hỗ trợ sinh viên FPT Polytechnic tối ưu hóa thời gian học tập, tóm tắt kiến thức và giải đáp thắc mắc lập trình tức thì.</p>
          <button onClick={() => onNavigate('chatbot')} className="group bg-white text-blue-700 hover:bg-blue-50 font-bold py-4 px-8 rounded-full shadow-lg transition-all duration-300 transform hover:-translate-y-1 flex items-center gap-2 mx-auto">
            Trải Nghiệm Ngay <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
          </button>
        </div>
      </section>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 w-full max-w-6xl px-4 mb-20">
        <div onClick={() => onNavigate('summarizer')} className="bg-white p-8 rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer border border-slate-100 group">
          <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform"><BookOpen className="w-7 h-7" /></div>
          <h3 className="text-xl font-bold text-slate-800 mb-3">Tóm Tắt Bài Giảng</h3>
          <p className="text-slate-600 leading-relaxed">Sử dụng công nghệ NLP tiên tiến để rút gọn nội dung cốt lõi từ tài liệu dài chỉ trong vài giây.</p>
        </div>
        <div onClick={() => onNavigate('scheduler')} className="bg-white p-8 rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer border border-slate-100 group">
          <div className="w-14 h-14 bg-violet-100 text-violet-600 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform"><Calendar className="w-7 h-7" /></div>
          <h3 className="text-xl font-bold text-slate-800 mb-3">Lên Lịch Thông Minh</h3>
          <p className="text-slate-600 leading-relaxed">Tự động sắp xếp thời gian biểu học tập và nghỉ ngơi khoa học dựa trên thói quen cá nhân của bạn.</p>
        </div>
        <div onClick={() => onNavigate('chatbot')} className="bg-white p-8 rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 cursor-pointer border border-slate-100 group">
          <div className="w-14 h-14 bg-amber-100 text-amber-600 rounded-xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform"><MessageCircle className="w-7 h-7" /></div>
          <h3 className="text-xl font-bold text-slate-800 mb-3">Trợ Lý 24/7</h3>
          <p className="text-slate-600 leading-relaxed">Giải đáp thắc mắc về lập trình Java, Python, JavaScript và các môn học khác bất cứ lúc nào.</p>
        </div>
      </div>
    </div>
  );
};

const Summarizer: React.FC = () => {
  const [inputText, setInputText] = useState('');
  const [summary, setSummary] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const handleSummarize = async () => {
    if (!inputText.trim()) return;
    setLoading(true);
    setSummary('');
    try {
      const result = await summarizeContent(inputText);
      setSummary(result);
    } catch (error) {
      setSummary('Đã có lỗi xảy ra. Vui lòng thử lại.');
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const text = event.target?.result;
        if (typeof text === 'string') setInputText(text);
      };
      reader.readAsText(file);
    }
  };

  const copyToClipboard = () => {
    navigator.clipboard.writeText(summary);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="text-center mb-8"><h2 className="text-3xl font-bold text-slate-800 mb-2">Tóm Tắt Bài Giảng</h2><p className="text-slate-600">Dán nội dung hoặc tải lên file văn bản để nhận tóm tắt nhanh chóng.</p></div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 h-[600px]">
        <div className="flex flex-col bg-white p-4 rounded-xl shadow-sm border border-slate-200">
          <div className="flex justify-between items-center mb-4">
            <label className="font-semibold text-slate-700 flex items-center gap-2"><FileText className="w-5 h-5 text-blue-500" /> Nội dung gốc</label>
            <div className="relative">
              <input type="file" accept=".txt,.md,.js,.java,.py" onChange={handleFileUpload} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
              <button className="text-sm bg-slate-100 hover:bg-slate-200 text-slate-600 px-3 py-1.5 rounded-lg flex items-center gap-2 transition-colors"><Upload className="w-4 h-4" /> Upload File</button>
            </div>
          </div>
          <textarea className="flex-1 w-full p-4 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none resize-none text-sm leading-relaxed" placeholder="Dán nội dung bài học, code, hoặc ghi chú vào đây..." value={inputText} onChange={(e) => setInputText(e.target.value)}></textarea>
          <button onClick={handleSummarize} disabled={loading || !inputText} className="mt-4 w-full bg-blue-600 hover:bg-blue-700 disabled:bg-blue-300 text-white font-semibold py-3 px-4 rounded-lg transition-all flex items-center justify-center gap-2 shadow-md">
            {loading ? <><Loader2 className="w-5 h-5 animate-spin" /> Đang phân tích...</> : 'Tóm Tắt Ngay'}
          </button>
        </div>
        <div className="flex flex-col bg-white p-4 rounded-xl shadow-sm border border-slate-200 relative">
          <div className="flex justify-between items-center mb-4">
            <label className="font-semibold text-slate-700 flex items-center gap-2"><span className="bg-emerald-100 p-1 rounded">✨</span> Kết quả AI</label>
            {summary && <button onClick={copyToClipboard} className="text-slate-400 hover:text-blue-600 transition-colors" title="Sao chép">{copied ? <Check className="w-5 h-5 text-green-500" /> : <Copy className="w-5 h-5" />}</button>}
          </div>
          <div className="flex-1 overflow-y-auto bg-slate-50 rounded-lg p-4 border border-slate-200">
            {loading ? <div className="h-full flex flex-col items-center justify-center text-slate-400"><Loader2 className="w-8 h-8 animate-spin mb-2 text-blue-500" /><p>Gemini đang đọc hiểu nội dung...</p></div> : summary ? <div className="prose prose-sm max-w-none text-slate-700 prose-headings:text-slate-800 prose-a:text-blue-600"><ReactMarkdown>{summary}</ReactMarkdown></div> : <div className="h-full flex items-center justify-center text-slate-400 italic">Kết quả tóm tắt sẽ hiển thị ở đây</div>}
          </div>
        </div>
      </div>
    </div>
  );
};

const Scheduler: React.FC = () => {
  const [prefs, setPrefs] = useState<SchedulePreferences>({ wakeUpTime: '07:00', sleepTime: '23:00', subjects: '', focusLevel: 'balanced' });
  const [schedule, setSchedule] = useState<ScheduleItem[]>([]);
  const [loading, setLoading] = useState(false);
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault(); setLoading(true);
    try { const result = await generateSchedule(prefs); setSchedule(result); } catch (error) { console.error(error); } finally { setLoading(false); }
  };
  const getCategoryColor = (c: string) => {
    if (c === 'study') return 'bg-blue-100 text-blue-800 border-blue-200';
    if (c === 'break') return 'bg-emerald-100 text-emerald-800 border-emerald-200';
    if (c === 'personal') return 'bg-amber-100 text-amber-800 border-amber-200';
    if (c === 'class') return 'bg-purple-100 text-purple-800 border-purple-200';
    return 'bg-slate-100 text-slate-800 border-slate-200';
  };
  return (
    <div className="max-w-5xl mx-auto">
      <div className="text-center mb-10"><h2 className="text-3xl font-bold text-slate-800 mb-2">Lên Lịch Tự Động</h2><p className="text-slate-600">Nhập thông tin cá nhân để AI tối ưu hóa thời gian biểu cho bạn.</p></div>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          <form onSubmit={handleSubmit} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 space-y-5 sticky top-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-2"><Clock className="w-4 h-4" /> Thời gian ngủ/nghỉ</label>
              <div className="grid grid-cols-2 gap-4">
                <div><span className="text-xs text-slate-500 mb-1 block">Thức dậy</span><input type="time" value={prefs.wakeUpTime} onChange={(e) => setPrefs({...prefs, wakeUpTime: e.target.value})} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" required /></div>
                <div><span className="text-xs text-slate-500 mb-1 block">Đi ngủ</span><input type="time" value={prefs.sleepTime} onChange={(e) => setPrefs({...prefs, sleepTime: e.target.value})} className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none" required /></div>
              </div>
            </div>
            <div><label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-2"><Book className="w-4 h-4" /> Môn học / Nhiệm vụ</label><textarea value={prefs.subjects} onChange={(e) => setPrefs({...prefs, subjects: e.target.value})} placeholder="VD: Java cơ bản..." className="w-full p-3 bg-slate-50 border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none h-24 resize-none text-sm" required /></div>
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2 flex items-center gap-2"><Zap className="w-4 h-4" /> Cường độ học</label>
              <div className="grid grid-cols-3 gap-2">{(['relaxed', 'balanced', 'intense'] as const).map((level) => (<button key={level} type="button" onClick={() => setPrefs({...prefs, focusLevel: level})} className={`p-2 rounded-lg text-sm capitalize border transition-all ${prefs.focusLevel === level ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}>{level === 'relaxed' ? 'Thoải mái' : level === 'balanced' ? 'Cân bằng' : 'Căng thẳng'}</button>))}</div>
            </div>
            <button type="submit" disabled={loading} className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-3 px-4 rounded-xl transition-all shadow-lg hover:shadow-xl flex items-center justify-center gap-2">{loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <><CalendarCheck className="w-5 h-5" /> Tạo Lịch Trình</>}</button>
          </form>
        </div>
        <div className="lg:col-span-2">
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden min-h-[500px] flex flex-col">
             <div className="bg-slate-50 p-4 border-b border-slate-200 flex justify-between items-center"><h3 className="font-bold text-slate-700">Lịch Trình Đề Xuất</h3><span className="text-xs font-medium text-slate-500 px-2 py-1 bg-slate-200 rounded">{new Date().toLocaleDateString('vi-VN')}</span></div>
             <div className="p-6 flex-1 overflow-y-auto">
                {loading ? <div className="h-full flex flex-col items-center justify-center space-y-4"><Loader2 className="w-10 h-10 text-blue-600 animate-spin" /><p className="text-slate-500 animate-pulse">AI đang tính toán...</p></div> : schedule.length > 0 ? (
                  <div className="relative border-l-2 border-slate-200 ml-3 space-y-8">
                    {schedule.map((item, index) => (
                      <div key={index} className="relative pl-8">
                        <div className={`absolute -left-[9px] top-0 w-4 h-4 rounded-full border-2 border-white shadow-sm ${item.category === 'study' ? 'bg-blue-500' : item.category === 'break' ? 'bg-emerald-400' : 'bg-slate-400'}`}></div>
                        <div className="flex flex-col sm:flex-row sm:items-start gap-2 sm:gap-6 group">
                          <div className="min-w-[120px]"><span className="text-sm font-bold text-slate-900 block">{item.time}</span><span className={`text-xs inline-block px-2 py-0.5 rounded-full mt-1 border ${getCategoryColor(item.category)}`}>{item.category}</span></div>
                          <div className="flex-1 pb-6 border-b border-slate-100 group-last:border-0 group-last:pb-0"><h4 className="text-lg font-semibold text-slate-800">{item.activity}</h4><p className="text-slate-500 text-sm mt-1">{item.notes}</p></div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : <div className="h-full flex flex-col items-center justify-center text-slate-400"><Moon className="w-16 h-16 mb-4 opacity-20" /><p>Chưa có lịch trình nào.</p></div>}
             </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const Chatbot: React.FC = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([{ id: '1', role: 'model', text: 'Xin chào! Mình là SmartStudy AI. Bạn cần giúp đỡ gì?', timestamp: new Date() }]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatSessionRef = useRef<any>(null);

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);
  useEffect(() => { chatSessionRef.current = createChatSession(); }, []);

  const handleSend = async () => {
    if (!input.trim() || isTyping) return;
    const userMsg: ChatMessage = { id: Date.now().toString(), role: 'user', text: input, timestamp: new Date() };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setIsTyping(true);
    try {
      const modelMsgId = (Date.now() + 1).toString();
      setMessages(prev => [...prev, { id: modelMsgId, role: 'model', text: '', timestamp: new Date() }]);
      const result = await chatSessionRef.current.sendMessageStream({ message: userMsg.text });
      let fullText = '';
      for await (const chunk of result) {
        const text = (chunk as GenerateContentResponse).text;
        if (text) { fullText += text; setMessages(prev => prev.map(msg => msg.id === modelMsgId ? { ...msg, text: fullText } : msg)); }
      }
    } catch (e) { setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text: 'Lỗi kết nối.', timestamp: new Date() }]); } finally { setIsTyping(false); }
  };

  return (
    <div className="max-w-4xl mx-auto h-[calc(100vh-140px)] flex flex-col bg-white rounded-2xl shadow-lg border border-slate-200 overflow-hidden">
      <div className="bg-blue-600 p-4 text-white flex justify-between items-center shadow-md z-10">
        <div className="flex items-center gap-3"><div className="bg-white/20 p-2 rounded-full backdrop-blur-sm"><Bot className="w-6 h-6" /></div><div><h3 className="font-bold text-lg">Trợ Lý SmartStudy</h3><p className="text-blue-100 text-xs">Online • Gemini 2.5 Flash</p></div></div>
        <button onClick={() => { setMessages([]); chatSessionRef.current = createChatSession(); }} className="p-2 hover:bg-white/10 rounded-full transition-colors"><RefreshCw className="w-5 h-5" /></button>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-slate-50">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex items-start gap-3 max-w-[85%] ${msg.role === 'user' ? 'ml-auto flex-row-reverse' : ''}`}>
            <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 shadow-sm ${msg.role === 'user' ? 'bg-slate-700 text-white' : 'bg-blue-100 text-blue-600'}`}>{msg.role === 'user' ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}</div>
            <div className={`p-4 rounded-2xl shadow-sm text-sm leading-relaxed ${msg.role === 'user' ? 'bg-blue-600 text-white rounded-tr-none' : 'bg-white text-slate-800 border border-slate-100 rounded-tl-none'}`}>{msg.role === 'model' && !msg.text ? <div className="flex gap-1 h-5 px-2"><span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce"></span><span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce delay-75"></span><span className="w-2 h-2 bg-blue-400 rounded-full animate-bounce delay-150"></span></div> : <div className={`prose prose-sm max-w-none ${msg.role === 'user' ? 'prose-invert' : ''}`}><ReactMarkdown>{msg.text}</ReactMarkdown></div>}</div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      <div className="p-4 bg-white border-t border-slate-100">
        <div className="relative flex items-center gap-2">
            <textarea value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if(e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSend(); }}} placeholder="Nhập tin nhắn..." className="w-full p-3 pr-12 bg-slate-100 border-0 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none resize-none shadow-inner" rows={1} style={{ minHeight: '48px' }} />
            <button onClick={handleSend} disabled={!input.trim() || isTyping} className="absolute right-2 p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors shadow-md">{isTyping ? <StopCircle className="w-5 h-5 animate-pulse" /> : <Send className="w-5 h-5" />}</button>
        </div>
      </div>
    </div>
  );
};

// --- APP & ROOT ---

function App() {
  const [currentView, setCurrentView] = useState<ViewType>('home');
  const NavItem = ({ view, icon: Icon, label }: { view: ViewType; icon: any; label: string }) => (
    <button onClick={() => setCurrentView(view)} className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${currentView === view ? 'bg-blue-100 text-blue-700 font-bold' : 'text-slate-600 hover:bg-slate-100'}`}><Icon className="w-4 h-4" /><span>{label}</span></button>
  );

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 h-16 flex justify-between items-center">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => setCurrentView('home')}><div className="bg-blue-600 p-1.5 rounded-lg"><GraduationCap className="w-6 h-6 text-white" /></div><span className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-700 to-indigo-700">SmartStudy</span></div>
          <nav className="hidden md:flex gap-1">
            <NavItem view="home" icon={LayoutGrid} label="Trang Chủ" />
            <NavItem view="summarizer" icon={FileText} label="Tóm Tắt" />
            <NavItem view="scheduler" icon={Calendar} label="Lên Lịch" />
            <NavItem view="chatbot" icon={MessageSquare} label="Chatbot" />
          </nav>
          <div className="md:hidden"><button onClick={() => setCurrentView(currentView === 'home' ? 'chatbot' : 'home')} className="text-slate-600">{currentView === 'home' ? 'Start' : 'Back'}</button></div>
        </div>
      </header>
      <main className="flex-grow max-w-7xl mx-auto w-full px-4 py-8">
        {currentView === 'home' && <Hero onNavigate={setCurrentView} />}
        {currentView === 'summarizer' && <Summarizer />}
        {currentView === 'scheduler' && <Scheduler />}
        {currentView === 'chatbot' && <Chatbot />}
      </main>
      <footer className="bg-white border-t border-slate-200 py-8 mt-auto"><div className="text-center text-sm text-slate-500"><p>Bản quyền thuộc về Thái Triêk Việt Hoàng (Pk04665) &copy; 2025.</p><span className="text-slate-400">Powered by Google Gemini API</span></div></footer>
    </div>
  );
}

const rootElement = document.getElementById('root');
if (!rootElement) throw new Error("Could not find root element to mount to");
const root = ReactDOM.createRoot(rootElement);
root.render(<React.StrictMode><App /></React.StrictMode>);
