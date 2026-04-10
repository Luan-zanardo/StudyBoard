'use client'

import * as React from 'react'
import {
  Calendar,
  ChevronRight,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Plus,
  BookOpen,
} from 'lucide-react'

import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
} from '@/components/ui/sidebar'
import { createClient } from '@/utils/supabase/client'
import { useRouter, useParams } from 'next/navigation'
import { toast } from 'sonner'
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from '@/components/ui/collapsible'

function SemesterCollapsible({ 
  semester, 
  activeId, 
  router, 
  params 
}: { 
  semester: any, 
  activeId: string | string[] | undefined, 
  router: any, 
  params: any 
}) {
  const isActive = activeId === semester.id
  const [isOpen, setIsOpen] = React.useState(isActive)

  // Sincroniza o estado caso a navegação mude externamente para este semestre
  React.useEffect(() => {
    if (isActive) setIsOpen(true)
  }, [isActive])

  return (
    <Collapsible 
      key={semester.id} 
      render={<SidebarMenuItem className="group/collapsible" />} 
      open={isOpen}
      onOpenChange={setIsOpen}
    >
      <SidebarMenuButton 
        render={<CollapsibleTrigger />}
      >
        <Calendar />
        <span>{semester.name}</span>
        <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90" />
      </SidebarMenuButton>
      <CollapsibleContent>
        <SidebarMenuSub>
          {semester.subjects?.map((subject: any) => (
            <SidebarMenuSubItem key={subject.id}>
              <SidebarMenuSubButton isActive={params.subjectId === subject.id} onClick={() => router.push(`/dashboard/subject/${subject.id}`)}>
                <BookOpen className="size-4 mr-2" />
                <span>{subject.name}</span>
              </SidebarMenuSubButton>
            </SidebarMenuSubItem>
          ))}
          <SidebarMenuSubItem>
            <SidebarMenuSubButton className="text-primary hover:text-primary/80" onClick={() => router.push(`/dashboard/semester/${semester.id}`)}>
              <Plus className="size-4 mr-2" />
              <span>Adicionar Matéria</span>
            </SidebarMenuSubButton>
          </SidebarMenuSubItem>
        </SidebarMenuSub>
      </CollapsibleContent>
    </Collapsible>
  )
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const [semesters, setSemesters] = React.useState<any[]>([])
  const [loading, setLoading] = React.useState(true)
  const supabase = createClient()
  const router = useRouter()
  const params = useParams()

  const fetchSemesters = React.useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from('semesters')
        .select(`
          id,
          name,
          subjects (
            id,
            name
          )
        `)
        .order('created_at', { ascending: false })

      if (error) throw error
      setSemesters(data || [])
    } catch (error) {
      console.error('Error fetching semesters:', error)
    } finally {
      setLoading(false)
    }
  }, [supabase])

  React.useEffect(() => {
    fetchSemesters()
  }, [fetchSemesters])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/login')
    router.refresh()
    toast.success('Até logo!')
  }

  return (
    <Sidebar {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" className="hover:bg-transparent">
              <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <GraduationCap className="size-5" />
              </div>
              <div className="flex flex-col gap-0.5 leading-none">
                <span className="font-bold text-lg">StudyBoard</span>
                <span className="text-xs text-muted-foreground">AI Planner</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip="Dashboard Geral" isActive={!params.subjectId && !params.semesterId} onClick={() => router.push('/dashboard')}>
              <LayoutDashboard />
              <span>Dashboard Geral</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>

        <SidebarMenu className="mt-4">
          <div className="px-3 py-2 text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Seus Semestres
          </div>
          {loading ? (
            <div className="px-4 py-2 text-sm text-muted-foreground">Carregando...</div>
          ) : semesters.length === 0 ? (
            <div className="px-4 py-2 text-sm text-muted-foreground italic">Nenhum semestre criado</div>
          ) : (
            semesters.map((semester) => (
              <SemesterCollapsible 
                key={semester.id} 
                semester={semester} 
                activeId={params.semesterId} 
                router={router} 
                params={params} 
              />
            ))
          )}
        </SidebarMenu>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton className="text-destructive hover:text-destructive hover:bg-destructive/10" onClick={handleLogout}>
              <LogOut />
              <span>Sair</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
