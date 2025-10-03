import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";

const Index = () => {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div className="text-center space-y-6">
        <h1 className="mb-4 text-4xl font-bold">SPACE Metrics Tool</h1>
        <p className="text-xl text-muted-foreground">Willkommen! Die Anwendung wird gerade entwickelt.</p>
        <div className="flex gap-4 justify-center">
          <Button onClick={() => navigate("/account")}>
            Mein Account
          </Button>
        </div>
      </div>
    </div>
  );
};

export default Index;
