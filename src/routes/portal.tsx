import { createFileRoute } from "@tanstack/react-router";
import { Workspace } from "@/components/manager/workspace";
export const Route = createFileRoute("/portal")({ component: () => <Workspace kind="customer" /> });
