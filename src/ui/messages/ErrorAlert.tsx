import { Icon } from "@/ui/shared/Icon";

interface ErrorAlertProps {
  id?: string;
  title: string;
  advice: string;
}

export function ErrorAlert({ id, title, advice }: ErrorAlertProps) {
  return (
    <div id={id} className="alert" role="alert">
      <Icon name="alert" />
      <div>
        <strong>{title}</strong>
        {advice}
      </div>
    </div>
  );
}
