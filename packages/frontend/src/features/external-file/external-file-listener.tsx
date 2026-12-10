// custom: shows the file Windows handed to the program, at start or later, and
// learns which notes were copied from a .md file
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { DarkwriteAPIClient } from "@/api/api-client";
import { EXTERNAL_FILE_ROUTE, onExternalFile, useExternalFile } from "./store";

export function ExternalFileListener() {
  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      const pending = await DarkwriteAPIClient.externalFile.takePending();
      if (pending.isErr() || !pending.value) return;
      useExternalFile.getState().setFile(pending.value);
      navigate(EXTERNAL_FILE_ROUTE);
    };
    load();
    DarkwriteAPIClient.externalFile.listSources().map((ids) => {
      useExternalFile.getState().setCopies(ids);
    });
    return onExternalFile(load);
  }, [navigate]);

  return null;
}
