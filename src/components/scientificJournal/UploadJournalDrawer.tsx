
import React from 'react';
import { Button } from "@/components/ui/button";
import { Upload } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

const UploadJournalDrawer = () => {
  const navigate = useNavigate();

  const handleOpenFullPage = () => {
    navigate('/upload-journal');
  };

  return (
    <Button 
      onClick={handleOpenFullPage}
      className="group gap-2 rounded-2xl bg-primary font-bold text-primary-foreground hover:bg-primary/90"
    >
      <Upload className="h-4 w-4" />
      انشر بحثك أو مجلّتك
    </Button>
  );
};

export default UploadJournalDrawer;
