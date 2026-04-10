'use client'

import { useState, useEffect, useCallback } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useParams, useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Plus, BookOpen, ArrowLeft, Trash2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { toast } from 'sonner'

const DAYS_OF_WEEK = [
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
  'Domingo',
  'EAD / Flexível'
]

export default function SemesterPage() {
  const params = useParams()
  const router = useRouter()
  const [semester, setSemester] = useState<any>(null)
  const [subjects, setSubjects] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [newSubject, setNewSubject] = useState({ name: '', day_of_week: '' })
  
  const supabase = createClient()

  const fetchSemesterData = useCallback(async () => {
    try {
      const { data: semData, error: semError } = await supabase
        .from('semesters')
        .select('*')
        .eq('id', params.semesterId)
        .single()

      if (semError) throw semError
      setSemester(semData)

      const { data: subData, error: subError } = await supabase
        .from('subjects')
        .select('*')
        .eq('semester_id', params.semesterId)
        .order('created_at', { ascending: true })

      if (subError) throw subError
      setSubjects(subData || [])
    } catch (error: any) {
      toast.error('Erro ao carregar dados: ' + error.message)
    } finally {
      setLoading(false)
    }
  }, [supabase, params.semesterId])

  useEffect(() => {
    fetchSemesterData()
  }, [fetchSemesterData])

  const handleCreateSubject = async () => {
    if (!newSubject.name.trim()) return

    try {
      const { error } = await supabase
        .from('subjects')
        .insert({
          name: newSubject.name,
          day_of_week: newSubject.day_of_week,
          semester_id: params.semesterId
        })

      if (error) throw error
      
      toast.success('Matéria adicionada com sucesso!')
      setNewSubject({ name: '', day_of_week: '' })
      setIsDialogOpen(false)
      fetchSemesterData()
      router.refresh()
    } catch (error: any) {
      toast.error('Erro ao criar matéria: ' + error.message)
    }
  }

  const handleDeleteSemester = async () => {
    if (!confirm('Tem certeza que deseja excluir este semestre e todas as suas matérias?')) return

    try {
      const { error } = await supabase
        .from('semesters')
        .delete()
        .eq('id', params.semesterId)

      if (error) throw error
      toast.success('Semestre excluído.')
      router.push('/dashboard')
      router.refresh()
    } catch (error: any) {
      toast.error('Erro ao excluir: ' + error.message)
    }
  }

  if (loading) return <div className="p-8 text-center">Carregando...</div>
  if (!semester) return <div className="p-8 text-center">Semestre não encontrado.</div>

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.push('/dashboard')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{semester.name}</h1>
            <p className="text-muted-foreground">Gerencie as matérias deste período acadêmico.</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="destructive" size="icon" onClick={handleDeleteSemester}>
            <Trash2 className="h-4 w-4" />
          </Button>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground hover:bg-primary/90 h-10 px-4 py-2 gap-2">
              <Plus className="h-4 w-4" /> Nova Matéria
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Adicionar Nova Matéria</DialogTitle>
                <DialogDescription>
                  Insira o nome da disciplina e o dia da semana (opcional).
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="sub-name">Nome da Matéria</Label>
                  <Input
                    id="sub-name"
                    placeholder="Ex: Desenvolvimento Mobile"
                    value={newSubject.name}
                    onChange={(e) => setNewSubject({ ...newSubject, name: e.target.value })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="day">Dia da Semana</Label>
                  <Select 
                    value={newSubject.day_of_week} 
                    onValueChange={(val) => setNewSubject({ ...newSubject, day_of_week: val })}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecione um dia" />
                    </SelectTrigger>
                    <SelectContent>
                      {DAYS_OF_WEEK.map((day) => (
                        <SelectItem key={day} value={day}>{day}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsDialogOpen(false)}>Cancelar</Button>
                <Button onClick={handleCreateSubject}>Adicionar Matéria</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {subjects.length === 0 ? (
          <div className="col-span-full flex flex-col items-center justify-center rounded-lg border border-dashed p-12 text-center">
            <BookOpen className="h-12 w-12 text-muted-foreground mb-4 opacity-20" />
            <h3 className="text-lg font-semibold">Nenhuma matéria neste semestre</h3>
            <p className="text-sm text-muted-foreground mb-4">Adicione as disciplinas que você irá cursar.</p>
            <Button onClick={() => setIsDialogOpen(true)}>Adicionar minha primeira matéria</Button>
          </div>
        ) : (
          subjects.map((subject) => (
            <Card key={subject.id} className="hover:border-primary/50 transition-colors cursor-pointer" onClick={() => router.push(`/dashboard/subject/${subject.id}`)}>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span>{subject.name}</span>
                  <BookOpen className="h-4 w-4 text-primary" />
                </CardTitle>
                <CardDescription>
                  {subject.day_of_week || 'Dia não definido'}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button variant="link" className="p-0 h-auto text-primary">Ver Cronograma &rarr;</Button>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  )
}
