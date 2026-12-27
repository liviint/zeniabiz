import { useSQLiteContext } from "expo-sqlite";
import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { useRouter } from "expo-router";
import { ensureLocalCompany } from "../../db/query/companies";
import { ensureMainBranch } from "../../db/query/branches"
import { ensureLocalUser } from "../../db/query/users";
import { loadActiveContext } from "../../db/utils";
import { logoutUser } from "../../utils/auth/logout"
import { authEvents } from "@/api";
import { versionUpdates } from "@/src/utils/versionUpdates";
import { migrateToMainBranch } from "@/src/db/migrations";


export default function SessionProvider({ children }) {
  const db = useSQLiteContext();
  const dispatch = useDispatch()
  const router = useRouter()
  const [ready, setReady] = useState(false);
  const [activeContext,setActiveContext] = useState(null)

useEffect(() => {
  (async () => {
    const session = await db.getFirstAsync(
      `SELECT * FROM app_session LIMIT 1`
    );

    if (session) {
      let ctx =  await loadActiveContext(db);
      setActiveContext(ctx)
      setReady(true)
    } else {
      const userUuid = await ensureLocalUser(db);
      await ensureLocalCompany(db, userUuid);
      await ensureMainBranch(db);
      let ctx =  await loadActiveContext(db);
      setActiveContext(ctx)
      setReady(true)
    }
  })();
}, []);

useEffect(() => {
  console.log(activeContext,"hello active ctx")
  if(activeContext?.company){
    migrateToMainBranch(
      db,
      activeContext.company
    );
    loadActiveContext(db);
  }

},[db,activeContext])

useEffect(() => {
  const handleUnauthorized = async () => {
    await logoutUser({
      db,
      dispatch,
      router,
      refreshToken: activeContext?.refresh_token,
    });
  };

  authEvents.on("unauthorized", handleUnauthorized);

  return () => {
    authEvents.off("unauthorized", handleUnauthorized);
  };
}, []);

useEffect(() => {
    const initialize = async () => {
        try {
            await versionUpdates(db);
        } catch (error) {
            console.error("App initialization failed:", error);
        }
    };

    initialize();
}, []);

  if (!ready) return null;
  return children;
}