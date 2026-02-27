import { NotebookWorkspace } from "@/components/notebook-workspace";

interface PageProps {
  params: Promise<{ id: string }>
}

export default async function NotebookPage({ params }: PageProps) {
  const { id } = await params

  return <NotebookWorkspace notebookId={id} />
}
