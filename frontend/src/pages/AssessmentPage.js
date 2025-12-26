import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';
import { Button } from '../components/ui/button';
import { Progress } from '../components/ui/progress';
import { RadioGroup, RadioGroupItem } from '../components/ui/radio-group';
import { Checkbox } from '../components/ui/checkbox';
import { Label } from '../components/ui/label';
import { BookOpen, ArrowRight, ArrowLeft, Check } from 'lucide-react';
import { toast } from 'sonner';

export default function AssessmentPage() {
  const [questions, setQuestions] = useState(null);
  const [currentSection, setCurrentSection] = useState(0);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const { updateUser } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    loadQuestions();
  }, []);

  const loadQuestions = async () => {
    try {
      const response = await api.getAssessmentQuestions();
      setQuestions(response.data);
    } catch (error) {
      toast.error('Failed to load assessment');
    } finally {
      setLoading(false);
    }
  };

  const handleSingleAnswer = (questionId, value) => {
    setAnswers(prev => ({ ...prev, [questionId]: value }));
  };

  const handleMultipleAnswer = (questionId, value, checked) => {
    setAnswers(prev => {
      const current = prev[questionId] || [];
      if (checked) {
        return { ...prev, [questionId]: [...current, value] };
      }
      return { ...prev, [questionId]: current.filter(v => v !== value) };
    });
  };

  const nextSection = () => {
    if (currentSection < questions.sections.length - 1) {
      setCurrentSection(prev => prev + 1);
    }
  };

  const prevSection = () => {
    if (currentSection > 0) {
      setCurrentSection(prev => prev - 1);
    }
  };

  const handleSubmit = async () => {
    setSubmitting(true);
    try {
      const formattedAnswers = Object.entries(answers).map(([key, value]) => ({
        question_id: key,
        answer: Array.isArray(value) ? value.join(',') : value
      }));
      
      await api.submitAssessment(formattedAnswers);
      updateUser({ has_completed_assessment: true });
      toast.success('Assessment completed! Welcome to FocusFlow.');
      navigate('/dashboard');
    } catch (error) {
      toast.error('Failed to submit assessment');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !questions) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse text-primary">Loading assessment...</div>
      </div>
    );
  }

  const section = questions.sections[currentSection];
  const progress = ((currentSection + 1) / questions.sections.length) * 100;
  const isLastSection = currentSection === questions.sections.length - 1;

  return (
    <div className="min-h-screen bg-background gradient-hero">
      {/* Header */}
      <div className="border-b border-border/50 bg-white/50 backdrop-blur-sm">
        <div className="max-w-3xl mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
              <BookOpen className="w-6 h-6 text-white" />
            </div>
            <div>
              <span className="font-heading text-xl font-bold text-foreground">FocusFlow</span>
              <p className="text-sm text-muted-foreground">Personalization Setup</p>
            </div>
          </div>
        </div>
      </div>

      {/* Progress */}
      <div className="max-w-3xl mx-auto px-4 pt-8">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-muted-foreground">Step {currentSection + 1} of {questions.sections.length}</span>
          <span className="text-sm font-medium text-primary">{Math.round(progress)}% complete</span>
        </div>
        <Progress value={progress} className="h-2" />
      </div>

      {/* Questions */}
      <div className="max-w-3xl mx-auto px-4 py-12">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSection}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
          >
            <h2 className="text-2xl font-bold text-foreground mb-8">{section.title}</h2>

            <div className="space-y-10">
              {section.questions.map((question, qIndex) => (
                <div key={question.id} className="elevated-card p-6" data-testid={`question-${question.id}`}>
                  <h3 className="text-lg font-medium text-foreground mb-6">
                    {qIndex + 1}. {question.question}
                  </h3>

                  {question.multiple ? (
                    <div className="space-y-3">
                      {question.options.map(option => {
                        const isChecked = (answers[question.id] || []).includes(option.value);
                        const currentSelections = answers[question.id] || [];
                        const isDisabled = !isChecked && currentSelections.length >= (question.max_select || 2);
                        
                        return (
                          <label
                            key={option.value}
                            className={`flex items-center gap-3 p-4 rounded-lg border cursor-pointer transition-colors ${
                              isChecked ? 'bg-secondary border-primary' : 'bg-white border-border hover:border-primary/50'
                            } ${isDisabled ? 'opacity-50 cursor-not-allowed' : ''}`}
                          >
                            <Checkbox
                              checked={isChecked}
                              disabled={isDisabled}
                              onCheckedChange={(checked) => handleMultipleAnswer(question.id, option.value, checked)}
                              data-testid={`option-${question.id}-${option.value}`}
                            />
                            <span className="text-foreground">{option.label}</span>
                          </label>
                        );
                      })}
                      {question.max_select && (
                        <p className="text-sm text-muted-foreground mt-2">Select up to {question.max_select}</p>
                      )}
                    </div>
                  ) : (
                    <RadioGroup
                      value={answers[question.id] || ''}
                      onValueChange={(value) => handleSingleAnswer(question.id, value)}
                    >
                      <div className="space-y-3">
                        {question.options.map(option => (
                          <label
                            key={option.value}
                            className={`flex items-center gap-3 p-4 rounded-lg border cursor-pointer transition-colors ${
                              answers[question.id] === option.value 
                                ? 'bg-secondary border-primary' 
                                : 'bg-white border-border hover:border-primary/50'
                            }`}
                          >
                            <RadioGroupItem 
                              value={option.value} 
                              data-testid={`option-${question.id}-${option.value}`}
                            />
                            <span className="text-foreground">{option.label}</span>
                          </label>
                        ))}
                      </div>
                    </RadioGroup>
                  )}
                </div>
              ))}
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Navigation */}
        <div className="flex items-center justify-between mt-12">
          <Button
            variant="ghost"
            onClick={prevSection}
            disabled={currentSection === 0}
            className="gap-2"
            data-testid="prev-section-btn"
          >
            <ArrowLeft className="w-4 h-4" />
            Previous
          </Button>

          {isLastSection ? (
            <Button
              onClick={handleSubmit}
              disabled={submitting}
              className="btn-hero gap-2"
              data-testid="submit-assessment-btn"
            >
              {submitting ? 'Saving...' : 'Complete Setup'}
              <Check className="w-4 h-4" />
            </Button>
          ) : (
            <Button
              onClick={nextSection}
              className="btn-hero gap-2"
              data-testid="next-section-btn"
            >
              Continue
              <ArrowRight className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
