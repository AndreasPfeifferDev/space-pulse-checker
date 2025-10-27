import { useTranslation } from "react-i18next";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import ActionItemCard from "./ActionItemCard";
import { useToast } from "@/hooks/use-toast";
import { useActionItems, useUpdateActionItemStatus } from "@/hooks/useActionItems";

interface ActionItemBoardProps {
  teamId: string;
  sprintDate?: string;
  onCreateNew?: () => void;
}

const ActionItemBoard = ({ teamId, sprintDate, onCreateNew }: ActionItemBoardProps) => {
  const { i18n, t } = useTranslation();
  const { toast } = useToast();
  const language = i18n.language as 'de' | 'en';
  
  // Use React Query hook for data fetching
  const { data: items = [], isLoading: loading, error } = useActionItems(teamId, sprintDate);
  const updateStatusMutation = useUpdateActionItemStatus();

  // Handle query errors
  if (error) {
    toast({
      title: t('toast.error'),
      description: t('sprint.toastLoadError'),
      variant: 'destructive'
    });
  }

  const handleStatusChange = async (itemId: string, newStatus: 'todo' | 'in_progress' | 'done') => {
    updateStatusMutation.mutate(
      { itemId, newStatus },
      {
        onSuccess: () => {
          toast({
            title: t('toast.success'),
            description: t('sprint.toastStatusUpdated')
          });
        },
        onError: (error: any) => {
          console.error('Error updating status:', error);
          toast({
            title: t('toast.error'),
            description: t('sprint.toastStatusUpdateError'),
            variant: 'destructive'
          });
        },
      }
    );
  };

  const todoItems = items.filter(item => item.status === 'todo');
  const inProgressItems = items.filter(item => item.status === 'in_progress');
  const doneItems = items.filter(item => item.status === 'done');

  const columns = [
    {
      title: t('sprint.columnTodo'),
      items: todoItems,
      status: 'todo' as const
    },
    {
      title: t('sprint.columnInProgress'),
      items: inProgressItems,
      status: 'in_progress' as const
    },
    {
      title: t('sprint.columnDone'),
      items: doneItems,
      status: 'done' as const
    }
  ];

  if (loading) {
    return (
      <Card>
        <CardContent className="pt-6">
          <p className="text-center text-muted-foreground">
            {t('common.loading')}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h3 className="text-lg font-semibold">
          {t('sprint.title')}
        </h3>
        {onCreateNew && (
          <Button onClick={onCreateNew} size="sm">
            <Plus className="h-4 w-4 mr-1" />
            {t('sprint.newTask')}
          </Button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {columns.map((column) => (
          <Card key={column.status}>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium flex items-center justify-between">
                <span>{column.title}</span>
                <span className="text-muted-foreground">({column.items.length})</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {column.items.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">
                  {t('sprint.noTasks')}
                </p>
              ) : (
                column.items.map((item) => (
                  <ActionItemCard
                    key={item.id}
                    item={item}
                    onStatusChange={handleStatusChange}
                  />
                ))
              )}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default ActionItemBoard;
