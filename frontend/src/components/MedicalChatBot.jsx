import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageCircle, X, Send, Loader2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
export const MedicalChatBot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: "Hello! I'm your medical assistant. I can help answer questions about breast cancer, symptoms, prevention, and general health. How can I assist you today?"
    }
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();
  const scrollRef = useRef(null);
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);
  const streamChat = async (userMessage) => {
    setIsLoading(true);
    const newMessages = [...messages, { role: "user", content: userMessage }];
    setMessages(newMessages);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/medical-chat`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY}`
          },
          body: JSON.stringify({ messages: newMessages })
        }
      );
      if (response.status === 429 || response.status === 402) {
        const error = await response.json();
        toast({
          title: "Service Unavailable",
          description: error.error,
          variant: "destructive"
        });
        setMessages(newMessages.slice(0, -1));
        setIsLoading(false);
        return;
      }
      if (!response.ok || !response.body) {
        throw new Error("Failed to start stream");
      }
      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let assistantMessage = "";
      let textBuffer = "";
      setMessages([...newMessages, { role: "assistant", content: "" }]);
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        textBuffer += decoder.decode(value, { stream: true });
        let newlineIndex;
        while ((newlineIndex = textBuffer.indexOf("\n")) !== -1) {
          let line = textBuffer.slice(0, newlineIndex);
          textBuffer = textBuffer.slice(newlineIndex + 1);
          if (line.endsWith("\r")) line = line.slice(0, -1);
          if (line.startsWith(":") || line.trim() === "") continue;
          if (!line.startsWith("data: ")) continue;
          const jsonStr = line.slice(6).trim();
          if (jsonStr === "[DONE]") break;
          try {
            const parsed = JSON.parse(jsonStr);
            const content = parsed.choices?.[0]?.delta?.content;
            if (content) {
              assistantMessage += content;
              setMessages([...newMessages, { role: "assistant", content: assistantMessage }]);
            }
          } catch {
            continue;
          }
        }
      }
      setIsLoading(false);
    } catch (error) {
      console.error("Chat error:", error);
      toast({
        title: "Error",
        description: "Failed to get response. Please try again.",
        variant: "destructive"
      });
      setMessages(newMessages.slice(0, -1));
      setIsLoading(false);
    }
  };
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    streamChat(input);
    setInput("");
  };
  return <>
      {
    /* Floating Chat Button */
  }
      {!isOpen && <Button
    onClick={() => setIsOpen(true)}
    className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg bg-primary hover:bg-primary/90 z-50"
    size="icon"
  >
          <MessageCircle className="h-6 w-6" />
        </Button>}

      {
    /* Chat Window */
  }
      {isOpen && <Card className="fixed bottom-6 right-6 w-96 h-[32rem] shadow-2xl z-50 flex flex-col border-primary/20">
          {
    /* Header */
  }
          <div className="flex items-center justify-between p-4 border-b bg-primary/5">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
              <h3 className="font-semibold text-foreground">Medical Assistant</h3>
            </div>
            <Button
    onClick={() => setIsOpen(false)}
    variant="ghost"
    size="icon"
    className="h-8 w-8"
  >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {
    /* Messages */
  }
          <ScrollArea className="flex-1 p-4" ref={scrollRef}>
            <div className="space-y-4">
              {messages.map((message, index) => <div
    key={index}
    className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
  >
                  <div
    className={`max-w-[80%] rounded-lg px-4 py-2 ${message.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}
  >
                    <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                  </div>
                </div>)}
              {isLoading && <div className="flex justify-start">
                  <div className="bg-muted rounded-lg px-4 py-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                  </div>
                </div>}
            </div>
          </ScrollArea>

          {
    /* Input */
  }
          <form onSubmit={handleSubmit} className="p-4 border-t">
            <div className="flex gap-2">
              <Input
    value={input}
    onChange={(e) => setInput(e.target.value)}
    placeholder="Ask a medical question..."
    disabled={isLoading}
    className="flex-1"
  />
              <Button type="submit" disabled={isLoading || !input.trim()} size="icon">
                <Send className="h-4 w-4" />
              </Button>
            </div>
            <p className="text-xs text-muted-foreground mt-2">
              For educational purposes only. Not medical advice.
            </p>
          </form>
        </Card>}
    </>;
};
