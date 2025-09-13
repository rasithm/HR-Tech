import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Play, 
  Square, 
  Mic, 
  MicOff, 
  Video, 
  VideoOff,
  MessageSquare,
  Clock,
  User
} from "lucide-react";
import CodeEditor from "./CodeEditor";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { useLocation, useNavigate } from "react-router-dom";
import { useToast } from "@/components/ui/use-toast";

const InterviewSession = () => {
  const [isInterviewActive, setIsInterviewActive] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [isVideoOn, setIsVideoOn] = useState(true);
  const [timeElapsed, setTimeElapsed] = useState("00:00");
  const [currentSession, setCurrentSession] = useState<any>(null);
  const [messages, setMessages] = useState([
    { sender: "AI", text: "Hi! I'm Sarah, your AI interviewer. Ready to start your technical interview?" }
  ]);
  const [inputMessage, setInputMessage] = useState("");
  const [isSendingMessage, setIsSendingMessage] = useState(false);
  const [startTime, setStartTime] = useState<Date | null>(null);
  const [companies, setCompanies] = useState<any[]>([]);

  useEffect(() => {
    fetchCompanies();
  }, []);

  const fetchCompanies = async () => {
    try {
      const { data, error } = await supabase
        .from('companies')
        .select('*')
        .limit(1);
      
      if (error) throw error;
      setCompanies(data || []);
    } catch (error) {
      console.error('Error fetching companies:', error);
    }
  };
  
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const company = location.state?.company;

  const sampleCode = `function twoSum(nums, target) {
    // Write your solution here
    
}`;

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isInterviewActive && startTime) {
      interval = setInterval(() => {
        const now = new Date();
        const diff = Math.floor((now.getTime() - startTime.getTime()) / 1000);
        const minutes = Math.floor(diff / 60);
        const seconds = diff % 60;
        setTimeElapsed(`${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`);
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [isInterviewActive, startTime]);

  
  const startInterview = async () => {
    try {
      // Auto-select first company if no company selected
      const selectedCompany = company || (companies.length > 0 ? companies[0] : null);
      
      const { data, error } = await supabase.functions.invoke('interview-session', {
        body: {
          company_id: selectedCompany?.id,
          position: 'Software Engineer'
        }
      });

      if (error) throw error;

      setCurrentSession(data.session);
      setIsInterviewActive(true);
      setStartTime(new Date());
      
      // Add welcome message when interview starts
      setMessages(prev => [...prev, { 
        sender: "AI", 
        text: `Great! Let's start your interview for the Software Engineer position at ${selectedCompany?.name || 'this company'}. I'll ask you some technical questions and we can work through a coding problem together. Are you ready to begin?` 
      }]);
      
      toast({
        title: "Interview Started",
        description: "Good luck! Take your time and think through each problem.",
      });
    } catch (error) {
      console.error('Error starting interview:', error);
      toast({
        title: "Error",
        description: "Failed to start interview. Please try again.",
        variant: "destructive",
      });
    }
  };

  const endInterview = async () => {
    if (!currentSession) return;

    try {
      // Use fetch directly for PUT request since supabase.functions.invoke only supports POST
      const authHeader = (await supabase.auth.getSession()).data.session?.access_token;
      
      const response = await fetch(`https://vlykjvtxbyohneisyuzm.supabase.co/functions/v1/interview-session`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${authHeader}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          session_id: currentSession.id,
          overall_score: Math.floor(Math.random() * 30) + 70, // Random score for demo
          feedback: "Great performance! You demonstrated strong problem-solving skills.",
          recommendations: "Continue practicing system design and review advanced data structures."
        })
      });

      if (!response.ok) throw new Error('Failed to end interview');

      setIsInterviewActive(false);
      setStartTime(null);
      setTimeElapsed("00:00");
      
      toast({
        title: "Interview Completed",
        description: "Your results are being processed. Redirecting to results page...",
      });

      // Redirect to results page after a short delay
      setTimeout(() => {
        navigate('/results');
      }, 2000);
    } catch (error) {
      console.error('Error ending interview:', error);
      toast({
        title: "Error",
        description: "Failed to end interview. Please try again.",
        variant: "destructive",
      });
    }
  };

  const sendMessage = async () => {
    if (!inputMessage.trim() || !currentSession || isSendingMessage) return;

    const userMessage = inputMessage.trim();
    setInputMessage("");
    setIsSendingMessage(true);

    // Add user message to chat
    setMessages(prev => [...prev, { sender: "You", text: userMessage }]);

    try {
      const { data, error } = await supabase.functions.invoke('interview-session', {
        body: {
          type: 'chat',
          message: userMessage,
          session_id: currentSession.id
        }
      });

      if (error) throw error;

      // Add AI response to chat
      setMessages(prev => [...prev, { sender: "AI", text: data.message }]);
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: "Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSendingMessage(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 h-[calc(100vh-120px)]">
        {/* AI Avatar Video Chat */}
        <div className="space-y-6">
          <Card className="glass-card border-white/10 bg-transparent">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="font-orbitron text-xl text-foreground flex items-center">
                  <User className="w-5 h-5 mr-2 text-primary" />
                  AI Interviewer - Sarah ({company?.name || 'Tech Company'})
                </CardTitle>
                <Badge variant="outline" className="glass border-green-500/50 text-green-400">
                  {isInterviewActive ? "Live" : "Ready"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              {/* Video Container */}
              <div className="aspect-video bg-gradient-to-br from-slate-800 to-slate-900 rounded-lg mb-6 flex items-center justify-center relative overflow-hidden">
                <div className="absolute inset-0 bg-primary-gradient opacity-20"></div>
                <div className="relative z-10 text-center">
                  <div className="w-24 h-24 bg-primary-gradient rounded-full flex items-center justify-center mb-4 mx-auto animate-pulse">
                    <User className="w-12 h-12 text-white" />
                  </div>
                  <p className="text-foreground font-semibold">AI Interviewer Ready</p>
                  <p className="text-sm text-muted-foreground">Click start to begin interview</p>
                </div>
              </div>

              {/* Controls */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <Button
                    size="sm"
                    variant={isMuted ? "destructive" : "outline"}
                    onClick={() => setIsMuted(!isMuted)}
                    className="glass border-white/20"
                  >
                    {isMuted ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  </Button>
                  <Button
                    size="sm"
                    variant={!isVideoOn ? "destructive" : "outline"}
                    onClick={() => setIsVideoOn(!isVideoOn)}
                    className="glass border-white/20"
                  >
                    {isVideoOn ? <Video className="w-4 h-4" /> : <VideoOff className="w-4 h-4" />}
                  </Button>
                </div>

                <div className="flex items-center space-x-2">
                  <Clock className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-mono text-foreground">{timeElapsed}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Chat Interface */}
          <Card className="glass-card border-white/10 bg-transparent flex-1">
            <CardHeader>
              <CardTitle className="font-orbitron text-lg text-foreground flex items-center">
                <MessageSquare className="w-5 h-5 mr-2 text-primary" />
                Interview Chat
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4 h-48 overflow-y-auto mb-4">
                {messages.map((message, index) => (
                  <div 
                    key={index} 
                    className={`glass rounded-lg p-3 ${message.sender === 'You' ? 'ml-8' : ''}`}
                  >
                    <p className="text-sm text-muted-foreground mb-1">{message.sender === 'AI' ? 'AI Interviewer' : 'You'}</p>
                    <p className="text-foreground">{message.text}</p>
                  </div>
                ))}
                {isSendingMessage && (
                  <div className="glass rounded-lg p-3">
                    <p className="text-sm text-muted-foreground mb-1">AI Interviewer</p>
                    <p className="text-foreground">Thinking...</p>
                  </div>
                )}
              </div>

              {/* Chat Input */}
              {isInterviewActive && (
                <div className="flex space-x-2">
                  <input
                    type="text"
                    value={inputMessage}
                    onChange={(e) => setInputMessage(e.target.value)}
                    onKeyPress={handleKeyPress}
                    placeholder="Type your response..."
                    className="flex-1 glass rounded-lg px-3 py-2 text-sm text-foreground placeholder-muted-foreground border border-white/10 focus:border-white/20 focus:outline-none"
                    disabled={isSendingMessage}
                  />
                  <Button
                    onClick={sendMessage}
                    size="sm"
                    disabled={!inputMessage.trim() || isSendingMessage}
                    className="bg-primary-gradient hover:opacity-90 text-white px-4"
                  >
                    Send
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Coding Editor */}
        <div className="space-y-6">
          <div className="flex-1">
            <CodeEditor />
          </div>

          {/* Interview Controls */}
          <Card className="glass-card border-white/10 bg-transparent">
            <CardContent className="p-6">
              <div className="flex items-center justify-center space-x-4">
                {!isInterviewActive ? (
                  <Button 
                    size="lg"
                    onClick={startInterview}
                    className="bg-primary-gradient hover:opacity-90 text-white px-8"
                  >
                    <Play className="w-5 h-5 mr-2" />
                    Start Interview
                  </Button>
                ) : (
                  <Button 
                    size="lg"
                    variant="destructive"
                    onClick={endInterview}
                    className="px-8"
                  >
                    <Square className="w-5 h-5 mr-2" />
                    End Interview
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default InterviewSession;