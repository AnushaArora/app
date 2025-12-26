import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { Button } from '../components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Progress } from '../components/ui/progress';
import {
  BookOpen, Flame, Clock, FileText, Play, Pause, RotateCcw,
  Upload, Settings, LogOut, Brain, ChevronRight, Plus
} from 'lucide-react';
import { toast } from 'sonner';

const formatTime = (seconds) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

export default function DashboardPage() {
  const { user, logout } = useAuth();
  const [stats, setStats] = useState(null);
  const [preferences, setPreferences] = useState(null);
  const [contents, setContents] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Timer state
  const [timerActive, setTimerActive] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [sessionId, setSessionId] = useState(null);
  const [isBreak, setIsBreak] = useState(false);

  useEffect(() => {
    loadDashboardData();
  }, []);

  useEffect(() => {
    let interval;
    if (timerActive && timerSeconds > 0) {
      interval = setInterval(() => {
        setTimerSeconds(prev => prev - 1);
      }, 1000);
    } else if (timerSeconds === 0 && timerActive) {
      handleTimerComplete();
    }
    return () => clearInterval(interval);
  }, [timerActive, timerSeconds]);

  const loadDashboardData = async () => {
    try {
      const [statsRes, prefsRes, contentRes] = await Promise.all([
        api.getDashboardStats(),
        api.getPreferences(),
        api.getContent()
      ]);
      setStats(statsRes.data);
      setPreferences(prefsRes.data);
      setContents(contentRes.data);
      setTimerSeconds(prefsRes.data.focus_session_length * 60);
    } catch (error) {
      toast.error('Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleTimerComplete = useCallback(async () => {
    setTimerActive(false);
    
    if (!isBreak && sessionId) {
      // End focus session
      try {
        await api.endSession({
          session_id: sessionId,
          duration_minutes: preferences.focus_session_length
        });
        toast.success('Focus session complete! Take a break.');
        loadDashboardData();
      } catch (error) {
        console.error('Failed to end session:', error);
      }
      setSessionId(null);
      setIsBreak(true);
      setTimerSeconds(preferences.break_length * 60);
    } else {
      // End break
      toast.success('Break over! Ready for another focus session?');
      setIsBreak(false);
      setTimerSeconds(preferences.focus_session_length * 60);
    }
  }, [isBreak, sessionId, preferences]);

  const startTimer = async () => {
    if (!isBreak) {
      try {
        const response = await api.startSession({ session_type: 'focus' });
        setSessionId(response.data.session_id);
      } catch (error) {
        console.error('Failed to start session:', error);
      }
    }
    setTimerActive(true);
  };

  const pauseTimer = () => {
    setTimerActive(false);
  };

  const resetTimer = () => {
    setTimerActive(false);
    setIsBreak(false);
    setTimerSeconds(preferences?.focus_session_length * 60 || 25 * 60);
    setSessionId(null);
  };

  const totalTime = isBreak 
    ? (preferences?.break_length || 5) * 60 
    : (preferences?.focus_session_length || 25) * 60;
  const timerProgress = ((totalTime - timerSeconds) / totalTime) * 100;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-primary">Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Sidebar */}
      <aside className="fixed left-0 top-0 bottom-0 w-64 bg-white border-r border-border/50 p-6 hidden lg:flex flex-col">
        <div className="flex items-center gap-3 mb-10">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
            <BookOpen className="w-6 h-6 text-white" />
          </div>
          <span className="font-heading text-xl font-bold text-foreground">FocusFlow</span>
        </div>

        <nav className="space-y-2 flex-1">
          <Link to="/dashboard" className="flex items-center gap-3 px-4 py-3 rounded-lg bg-secondary text-foreground font-medium">
            <Brain className="w-5 h-5" />
            Dashboard
          </Link>
          <Link to="/content" className="flex items-center gap-3 px-4 py-3 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors">
            <FileText className="w-5 h-5" />
            My Content
          </Link>
          <Link to="/settings" className="flex items-center gap-3 px-4 py-3 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground transition-colors">
            <Settings className="w-5 h-5" />
            Settings
          </Link>
        </nav>

        <div className="border-t border-border pt-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
              <span className="text-primary font-medium">{user?.name?.charAt(0).toUpperCase()}</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="font-medium text-foreground truncate">{user?.name}</p>
              <p className="text-sm text-muted-foreground truncate">{user?.email}</p>
            </div>
          </div>
          <Button 
            variant="ghost" 
            className="w-full justify-start text-muted-foreground" 
            onClick={logout}
            data-testid="logout-btn"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Log out
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="lg:ml-64 p-6 lg:p-10">
        {/* Mobile Header */}
        <div className="lg:hidden flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <BookOpen className="w-5 h-5 text-white" />
            </div>
            <span className="font-heading text-lg font-bold">FocusFlow</span>
          </div>
          <Button variant="ghost" size="icon" onClick={logout}>
            <LogOut className="w-5 h-5" />
          </Button>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-8"
        >
          {/* Welcome */}
          <div>
            <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="dashboard-welcome">
              Welcome back, {user?.name?.split(' ')[0]}
            </h1>
            <p className="text-muted-foreground">Ready to focus? Let's continue your learning journey.</p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Card className="elevated-card" data-testid="streak-card">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-orange-100 flex items-center justify-center">
                    <Flame className="w-6 h-6 text-orange-500" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Focus Streak</p>
                    <p className="text-2xl font-bold text-foreground">{stats?.focus_streak || 0} days</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="elevated-card" data-testid="sessions-card">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-green-100 flex items-center justify-center">
                    <Brain className="w-6 h-6 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Sessions</p>
                    <p className="text-2xl font-bold text-foreground">{stats?.completed_sessions || 0}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="elevated-card" data-testid="time-card">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
                    <Clock className="w-6 h-6 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Study Time</p>
                    <p className="text-2xl font-bold text-foreground">{stats?.total_study_time || 0} min</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="elevated-card" data-testid="content-card">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-purple-100 flex items-center justify-center">
                    <FileText className="w-6 h-6 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Content</p>
                    <p className="text-2xl font-bold text-foreground">{stats?.content_count || 0}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Main Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Timer Section */}
            <Card className="lg:col-span-5 elevated-card" data-testid="timer-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5 text-primary" />
                  {isBreak ? 'Break Time' : 'Focus Session'}
                </CardTitle>
              </CardHeader>
              <CardContent className="text-center">
                <div className="relative w-48 h-48 mx-auto mb-6">
                  <svg className="w-full h-full transform -rotate-90">
                    <circle
                      cx="96" cy="96" r="88"
                      stroke="currentColor"
                      strokeWidth="8"
                      fill="none"
                      className="text-muted"
                    />
                    <circle
                      cx="96" cy="96" r="88"
                      stroke="currentColor"
                      strokeWidth="8"
                      fill="none"
                      strokeDasharray={2 * Math.PI * 88}
                      strokeDashoffset={2 * Math.PI * 88 * (1 - timerProgress / 100)}
                      strokeLinecap="round"
                      className={isBreak ? 'text-accent' : 'text-primary'}
                      style={{ transition: 'stroke-dashoffset 0.5s' }}
                    />
                  </svg>
                  <div className="absolute inset-0 flex items-center justify-center">
                    <span className="text-4xl font-mono font-bold text-foreground" data-testid="timer-display">
                      {formatTime(timerSeconds)}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-center gap-4">
                  {!timerActive ? (
                    <Button onClick={startTimer} className="btn-hero" data-testid="start-timer-btn">
                      <Play className="w-5 h-5 mr-2" />
                      Start
                    </Button>
                  ) : (
                    <Button onClick={pauseTimer} variant="outline" className="rounded-full px-6" data-testid="pause-timer-btn">
                      <Pause className="w-5 h-5 mr-2" />
                      Pause
                    </Button>
                  )}
                  <Button onClick={resetTimer} variant="ghost" size="icon" data-testid="reset-timer-btn">
                    <RotateCcw className="w-5 h-5" />
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Upload Section */}
            <Card className="lg:col-span-7 elevated-card" data-testid="upload-section">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="w-5 h-5 text-primary" />
                  Start Learning
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Link to="/content?mode=text" className="block">
                    <div className="elevated-card interactive-card p-6 text-center h-full" data-testid="upload-text-card">
                      <div className="w-14 h-14 rounded-xl bg-secondary flex items-center justify-center mx-auto mb-4">
                        <FileText className="w-7 h-7 text-primary" />
                      </div>
                      <h3 className="font-semibold text-foreground mb-2">Paste Text</h3>
                      <p className="text-sm text-muted-foreground">Transform any text into bionic format</p>
                    </div>
                  </Link>

                  <Link to="/content?mode=pdf" className="block">
                    <div className="elevated-card interactive-card p-6 text-center h-full" data-testid="upload-pdf-card">
                      <div className="w-14 h-14 rounded-xl bg-secondary flex items-center justify-center mx-auto mb-4">
                        <Upload className="w-7 h-7 text-primary" />
                      </div>
                      <h3 className="font-semibold text-foreground mb-2">Upload PDF</h3>
                      <p className="text-sm text-muted-foreground">Extract and process PDF documents</p>
                    </div>
                  </Link>
                </div>
              </CardContent>
            </Card>

            {/* Recent Content */}
            <Card className="lg:col-span-12 elevated-card" data-testid="recent-content">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-primary" />
                  Recent Content
                </CardTitle>
                <Link to="/content">
                  <Button variant="ghost" size="sm" className="gap-1">
                    View All
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent>
                {contents.length === 0 ? (
                  <div className="text-center py-12">
                    <div className="w-16 h-16 rounded-full bg-muted flex items-center justify-center mx-auto mb-4">
                      <FileText className="w-8 h-8 text-muted-foreground" />
                    </div>
                    <p className="text-muted-foreground mb-4">No content yet. Start by uploading something!</p>
                    <Link to="/content">
                      <Button className="btn-soft" data-testid="add-content-btn">
                        <Plus className="w-4 h-4 mr-2" />
                        Add Content
                      </Button>
                    </Link>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {contents.slice(0, 6).map(content => (
                      <Link 
                        key={content.content_id} 
                        to={`/remapper/${content.content_id}`}
                        className="block"
                      >
                        <div className="p-4 rounded-lg border border-border hover:border-primary/50 transition-colors" data-testid={`content-item-${content.content_id}`}>
                          <div className="flex items-start gap-3">
                            <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center flex-shrink-0">
                              <FileText className="w-5 h-5 text-primary" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <h4 className="font-medium text-foreground truncate">{content.title}</h4>
                              <p className="text-sm text-muted-foreground">
                                {new Date(content.created_at).toLocaleDateString()}
                              </p>
                            </div>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
