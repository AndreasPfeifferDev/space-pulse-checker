import { useState } from "react";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { MessageSquare, Calendar, User, Clock, CheckCircle2 } from "lucide-react";
import { useTranslation } from "react-i18next";

interface ActionItem {
  id: string;
  title_de: string;
  title_en: string;
  description_de?: string;
  description_en?: string;
  status: 'todo' | 'in_progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  space_dimension?: string;
  space_score?: number;
  assigned_to?: string;
  assigned_to_email?: string;
  due_date?: string;
  estimated_effort_hours?: number;
  actual_effort_hours?: number;
  created_at: string;
  completed_at?: string;
  comment_count?: number;
}

interface ActionItemCardProps {
  item: ActionItem;
  onStatusChange?: (itemId: string, newStatus: ActionItem['status']) => void;
  onAssign?: (itemId: string) => void;
  onViewComments?: (itemId: string) => void;
  onEdit?: (itemId: string) => void;
}

const ActionItemCard = ({ 
  item, 
  onStatusChange, 
  onAssign,
  onViewComments,
  onEdit 
}: ActionItemCardProps) => {
  const { i18n } = useTranslation();
  const language = i18n.language as 'de' | 'en';
  
  const title = language === 'de' ? item.title_de : item.title_en;
  const description = language === 'de' ? item.description_de : item.description_en;

  const getPriorityVariant = (priority: string) => {
    switch (priority) {
      case 'high': return 'destructive';
      case 'medium': return 'default';
      case 'low': return 'secondary';
      default: return 'outline';
    }
  };

  const getStatusBadge = (status: string) => {
    const labels = {
      todo: language === 'de' ? 'Offen' : 'To Do',
      in_progress: language === 'de' ? 'In Bearbeitung' : 'In Progress',
      done: language === 'de' ? 'Fertig' : 'Done'
    };
    
    const variants: Record<string, "default" | "secondary" | "outline"> = {
      todo: 'outline',
      in_progress: 'default',
      done: 'secondary'
    };

    return (
      <Badge variant={variants[status]}>
        {labels[status as keyof typeof labels]}
      </Badge>
    );
  };

  const getPriorityLabel = (priority: string) => {
    const labels = {
      high: language === 'de' ? 'Hoch' : 'High',
      medium: language === 'de' ? 'Mittel' : 'Medium',
      low: language === 'de' ? 'Niedrig' : 'Low'
    };
    return labels[priority as keyof typeof labels];
  };

  const dimensionLabels = {
    satisfaction: language === 'de' ? 'Zufriedenheit' : 'Satisfaction',
    performance: language === 'de' ? 'Performance' : 'Performance',
    activity: language === 'de' ? 'Aktivität' : 'Activity',
    communication: language === 'de' ? 'Kommunikation' : 'Communication',
    efficiency: language === 'de' ? 'Effizienz' : 'Efficiency'
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString(language === 'de' ? 'de-DE' : 'en-US');
  };

  const handleStatusChange = (newStatus: ActionItem['status']) => {
    if (onStatusChange) {
      onStatusChange(item.id, newStatus);
    }
  };

  return (
    <Card className="hover:shadow-md transition-shadow">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <CardTitle className="text-base">{title}</CardTitle>
            {item.space_dimension && (
              <CardDescription className="mt-1">
                {dimensionLabels[item.space_dimension as keyof typeof dimensionLabels]}
                {item.space_score !== undefined && ` • Score: ${item.space_score}`}
              </CardDescription>
            )}
          </div>
          <div className="flex gap-2">
            {getStatusBadge(item.status)}
            <Badge variant={getPriorityVariant(item.priority)}>
              {getPriorityLabel(item.priority)}
            </Badge>
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-3">
        {description && (
          <p className="text-sm text-muted-foreground line-clamp-2">{description}</p>
        )}

        <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
          {item.assigned_to_email && (
            <div className="flex items-center gap-1">
              <User className="h-3 w-3" />
              <span>{item.assigned_to_email}</span>
            </div>
          )}
          
          {item.due_date && (
            <div className="flex items-center gap-1">
              <Calendar className="h-3 w-3" />
              <span>{formatDate(item.due_date)}</span>
            </div>
          )}
          
          {item.estimated_effort_hours && (
            <div className="flex items-center gap-1">
              <Clock className="h-3 w-3" />
              <span>{item.estimated_effort_hours}h</span>
            </div>
          )}

          {item.comment_count !== undefined && item.comment_count > 0 && (
            <div className="flex items-center gap-1 cursor-pointer hover:text-foreground" onClick={() => onViewComments?.(item.id)}>
              <MessageSquare className="h-3 w-3" />
              <span>{item.comment_count}</span>
            </div>
          )}
        </div>
      </CardContent>

      <CardFooter className="pt-3 flex gap-2 flex-wrap">
        {item.status === 'todo' && (
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => handleStatusChange('in_progress')}
          >
            {language === 'de' ? 'Starten' : 'Start'}
          </Button>
        )}
        
        {item.status === 'in_progress' && (
          <Button 
            variant="default" 
            size="sm"
            onClick={() => handleStatusChange('done')}
          >
            <CheckCircle2 className="h-4 w-4 mr-1" />
            {language === 'de' ? 'Fertigstellen' : 'Complete'}
          </Button>
        )}

        {item.status === 'done' && (
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => handleStatusChange('in_progress')}
          >
            {language === 'de' ? 'Wiedereröffnen' : 'Reopen'}
          </Button>
        )}

        {!item.assigned_to && (
          <Button 
            variant="outline" 
            size="sm"
            onClick={() => onAssign?.(item.id)}
          >
            {language === 'de' ? 'Zuweisen' : 'Assign'}
          </Button>
        )}

        <Button 
          variant="ghost" 
          size="sm"
          onClick={() => onViewComments?.(item.id)}
        >
          <MessageSquare className="h-4 w-4 mr-1" />
          {language === 'de' ? 'Kommentare' : 'Comments'} ({item.comment_count || 0})
        </Button>
      </CardFooter>
    </Card>
  );
};

export default ActionItemCard;
