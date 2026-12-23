"use client";
import AdminListFilters, { AdminFilterValues, useAdminListLoader } from "@/components/ui/admin-list-filters";
import { useState, useEffect } from "react";
import {
  Button,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  Table,
  TableBody,
  TableCell,
  TableColumn,
  TableHeader,
  TableRow,
  Tooltip,
  useDisclosure,
} from "@nextui-org/react";
import { motion } from "framer-motion";
import { useRouter } from "next/navigation";
import {
  MdAdd,
  MdDelete,
  MdEdit,
  MdArrowUpward,
  MdArrowDownward,
} from "react-icons/md";
import { toast } from "sonner";
import api from "@/utils/api/axios";
import DashboardPagination from "@/components/ui/dashboard-pagination";
import { Project } from "@/types/student-projects";

interface ProjectsResponse {
  items: Project[];
  meta: {
    total: number;
    page: number;
    limit: number;
  };
}

export default function StudentProjectsPage() {
  const router = useRouter();
  const [projects, setProjects] = useState<Project[]>([]);
  const [totalProjects, setTotalProjects] = useState(0);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<AdminFilterValues>({});
  const [rowsPerPage] = useState(5);
  const [loading, setLoading] = useState(true);
  const { isOpen, onOpen, onClose } = useDisclosure();
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);

  const fetchProjects = useAdminListLoader(async (signal) => {
    try {
      setLoading(true);
      const { data } = await api.get<ProjectsResponse>(
        `/student-projects?page=${page}&limit=${rowsPerPage}&sortBy=order&order=desc`,
        { params: filters, signal }
      );
      if (signal.aborted) return;
      setProjects(data.items);
      setTotalProjects(data.meta.total);
      setPage((current) => Math.min(current, Math.max(1, Math.ceil(data.meta.total / rowsPerPage))));
    } catch (error) {
      if (signal.aborted) return;
      setProjects([]);
      setTotalProjects(0);
      toast.error("Layihələr yüklənə bilmədi");
      console.error("Layihələri yükləmə xətası:", error);
    } finally {
      if (!signal.aborted) setLoading(false);
    }
  });

  useEffect(() => {
    fetchProjects();
  }, [fetchProjects, filters, page, rowsPerPage]);

  const handleDelete = async (project: Project) => {
    setSelectedProject(project);
    onOpen();
  };

  const confirmDelete = async () => {
    if (!selectedProject) return;

    try {
      await api.delete(`/student-projects/${selectedProject.id}`);
      toast.success("Layihə uğurla silindi");
      fetchProjects();
    } catch (error) {
      toast.error("Layihəni silmək mümkün olmadı");
      console.error("Layihəni silmə xətası:", error);
    } finally {
      onClose();
      setSelectedProject(null);
    }
  };

  const handleMove = async (project: Project, direction: "up" | "down") => {
    try {
      const newOrder =
        direction === "up" ? project.order + 1 : project.order - 1;
      await api.patch(`/student-projects/${project.id}`, { order: newOrder });
      await fetchProjects();
      toast.success("Sıralama uğurla yeniləndi");
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (error) {
      toast.error("Sıralama yenilənə bilmədi");
    }
  };

  const columns = [
    { name: "BAŞLIQ", uid: "title" },
    { name: "TƏSVİR", uid: "description" },
    { name: "KATEQORİYA", uid: "category" },
    { name: "SIRALA", uid: "order" },
    { name: "YARADILMA TARİXİ", uid: "createdAt" },
    { name: "ƏMƏLİYYATLAR", uid: "actions" },
  ];

  const renderCell = (project: Project, columnKey: string) => {
    switch (columnKey) {
      case "title":
        return (
          <div className="flex flex-col">
            <p className="text-bold text-small">{project.title.az}</p>
            <a
              href={project.link}
              target="_blank"
              rel="noopener noreferrer"
              className="text-tiny text-blue-500 hover:underline"
            >
              Layihəyə Bax
            </a>
          </div>
        );
      case "description":
        return (
          <p className="text-small">
            {project.description.az.length > 100
              ? `${project.description.az.substring(0, 100)}...`
              : project.description.az}
          </p>
        );
      case "category": {
        const catTitle = project.category?.title as any;
        const catName = project.category?.name as any;
        const displayCategory = catTitle?.az || catTitle?.ru || (typeof catTitle === "string" ? catTitle : null) || catName?.az || catName?.ru || (typeof catName === "string" ? catName : null) || "—";
        return <p className="text-small">{displayCategory}</p>;
      }
      case "order": {
        if (Object.keys(filters).length > 0) return <span className="text-tiny text-default-500" title="Sıralamanı dəyişmək üçün filtrləri təmizləyin">—</span>;
        const idx = projects.findIndex((p) => p.id === project.id);
        const globalPos = (page - 1) * rowsPerPage + idx;
        const isFirst = globalPos === 0;
        const isLast = globalPos === totalProjects - 1;
        return (
          <div className="flex flex-col gap-1 items-center">
            <Tooltip content="Yuxarı">
              <Button
                isIconOnly
                variant="light"
                size="sm"
                isDisabled={isFirst}
                onClick={() => handleMove(project, "up")}
              >
                <MdArrowUpward className="text-default-400" size={20} />
              </Button>
            </Tooltip>
            <span className="text-tiny text-default-400">Sıra: {globalPos + 1}</span>
            <Tooltip content="Aşağı">
              <Button
                isIconOnly
                variant="light"
                size="sm"
                isDisabled={isLast}
                onClick={() => handleMove(project, "down")}
              >
                <MdArrowDownward className="text-default-400" size={20} />
              </Button>
            </Tooltip>
          </div>
        );
      }
      case "createdAt":
        return (
          <div className="flex flex-col">
            <p className="text-bold text-small">
              {new Date(project.createdAt).toLocaleDateString("az-AZ")}
            </p>
            <p className="text-bold text-tiny text-default-400">
              {new Date(project.createdAt).toLocaleTimeString("az-AZ")}
            </p>
          </div>
        );
      case "actions":
        return (
          <div className="flex items-center gap-2">
            <Tooltip content="Düzəliş et">
              <Button
                isIconOnly
                variant="light"
                size="sm"
                onClick={() =>
                  router.push(`/dashboard/student-projects/edit/${project.id}`)
                }
              >
                <MdEdit className="text-default-400" size={20} />
              </Button>
            </Tooltip>
            <Tooltip content="Sil" color="danger">
              <Button
                isIconOnly
                variant="light"
                size="sm"
                onClick={() => handleDelete(project)}
              >
                <MdDelete className="text-danger" size={20} />
              </Button>
            </Tooltip>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div className="p-6 w-full">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
      >
        <div className="flex justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold">Tələbə Layihələri</h1>
            <p className="text-gray-500">Tələbə layihələrini idarə edin</p>
          </div>
          <Button
            color="primary"
            className="bg-jsyellow text-white"
            startContent={<MdAdd size={24} />}
            onClick={() => router.push("/dashboard/student-projects/create")}
          >
            Yeni Layihə
          </Button>
        </div>

        <AdminListFilters
          fields={[
            { key: "filterTitle", label: "Başlıq" },
            { key: "filterCategoryId", label: "Kateqoriya", source: "category" },
          ]}
          onApply={(next) => { setFilters(next); setPage(1); }}
        />

        {Object.keys(filters).length > 0 && <p className="mb-3 text-sm text-default-500">Sıralamanı dəyişmək üçün filtrləri təmizləyin.</p>}

        <Table
          aria-label="Tələbə layihələri cədvəli"
          bottomContent={
            <div className="flex w-full justify-center">
              <DashboardPagination
                page={page}
                total={Math.max(1, Math.ceil(totalProjects / rowsPerPage))}
                onChange={(p) => setPage(p)}
              />
            </div>
          }
        >
          <TableHeader columns={columns}>
            {(column) => (
              <TableColumn
                key={column.uid}
                align={column.uid === "actions" ? "center" : "start"}
              >
                {column.name}
              </TableColumn>
            )}
          </TableHeader>
          <TableBody
            items={projects}
            emptyContent="Nəticə tapılmadı"
            loadingContent={<div>Yüklənir...</div>}
            loadingState={loading ? "loading" : "idle"}
          >
            {(project) => (
              <TableRow key={project.id}>
                {columns.map((column) => (
                  <TableCell key={column.uid}>
                    {renderCell(project, column.uid)}
                  </TableCell>
                ))}
              </TableRow>
            )}
          </TableBody>
        </Table>

        <Modal isOpen={isOpen} onClose={onClose}>
          <ModalContent>
            {(onClose) => (
              <>
                <ModalHeader>Layihəni Sil</ModalHeader>
                <ModalBody>
                  <p>
                    &quot;{selectedProject?.title.az}&quot; layihəsini silmək
                    istədiyinizə əminsiniz?
                  </p>
                </ModalBody>
                <ModalFooter>
                  <Button variant="light" onPress={onClose}>
                    Ləğv et
                  </Button>
                  <Button color="danger" onPress={confirmDelete}>
                    Sil
                  </Button>
                </ModalFooter>
              </>
            )}
          </ModalContent>
        </Modal>
      </motion.div>
    </div>
  );
}
