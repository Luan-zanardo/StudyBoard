'use client'

import { useState, useEffect, useCallback, useMemo } from 'react'
import { createClient } from '@/utils/supabase/client'
import { useParams, useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { 
  Plus, 
  ArrowLeft, 
  FileUp, 
  FileText, 
  Sparkles, 
  Search, 
  Calendar as CalendarIcon, 
  Edit2, 
  Trash2, 
  CheckCircle2, 
  AlertCircle,
  Filter,
  MoreVertical,
  X,
  FileCheck
} from 'lucide-react'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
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
import { Badge } from '@/components/ui/badge'
import { toast } from 'sonner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from '@/components/ui/textarea'
import { 
  DropdownMenu, 
  DropdownMenuContent, 
  DropdownMenuItem, 
  DropdownMenuTrigger 
} from '@/components/ui/dropdown-menu'
import { Checkbox } from '@/components/ui/checkbox'
import { Skeleton } from '@/components/ui/skeleton'
import { PerformanceDashboard } from '@/components/performance-dashboard'

export default function SubjectPage() {
  const params = useParams()
  const router = useRouter()
  const [subject, setSubject] = useState<any>(null)
  const [lessons, setLessons] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [importing, setImporting] = useState(false)
  const [importText, setImportText] = useState('')
  const [importFile, setImportFile] = useState<File | null>(null)
  const [previewLessons, setPreviewLessons] = useState<any[]>([])
  const [isPreviewOpen, setIsPreviewOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [filters, setFilters] = useState<any>({
    exam: false,
    presentation: false,
    activity: false,
    n1: false,
  })

  // State for Editing Lesson
  const [editingLesson, setEditingLesson] = useState<any>(null)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)

  const supabase = createClient()

  const fetchSubjectData = useCallback(async () => {
    try {
      const { data: subData, error: subError } = await supabase
        .from('subjects')
        .select('*, semesters(name)')
        .eq('id', params.subjectId)
        .single()

      if (subError) throw subError
      setSubject(subData)

      const { data: lessData, error: lessError } = await supabase
        .from('lessons')
        .select('*')
        .eq('subject_id', params.subjectId)
        .order('date', { ascending: true })

      if (lessError) throw lessError
      setLessons(lessData || [])
    } catch (error: any) {
      toast.error('Erro ao carregar dados: ' + error.message)
    } finally {
      setLoading(false)
    }
  }, [supabase, params.subjectId])

  useEffect(() => {
    fetchSubjectData()
  }, [fetchSubjectData])

  const handleManualImport = async () => {
    if (!importText.trim()) return
    setImporting(true)
    try {
      const res = await fetch('/api/ai/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: importText })
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      setPreviewLessons(data.lessons)
      setIsPreviewOpen(true)
    } catch (error: any) {
      toast.error('Erro na extração com IA: ' + error.message)
    } finally {
      setImporting(false)
    }
  }

  const handleFileUpload = async () => {
    if (!importFile) return
    setImporting(true)
    try {
      const formData = new FormData()
      formData.append('file', importFile)
      
      const pdfRes = await fetch('/api/pdf/parse', {
        method: 'POST',
        body: formData
      })
      const pdfData = await pdfRes.json()
      if (pdfData.error) throw new Error(pdfData.error)

      const res = await fetch('/api/ai/extract', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: pdfData.text })
      })
      const data = await res.json()
      if (data.error) throw new Error(data.error)
      
      setPreviewLessons(data.lessons)
      setIsPreviewOpen(true)
    } catch (error: any) {
      toast.error('Erro no processamento do PDF: ' + error.message)
    } finally {
      setImporting(false)
    }
  }

  const saveImportedLessons = async () => {
    try {
      const lessonsToInsert = previewLessons.map(l => ({
        ...l,
        subject_id: params.subjectId
      }))
      
      const { error } = await supabase
        .from('lessons')
        .insert(lessonsToInsert)

      if (error) throw error
      
      toast.success(`${previewLessons.length} aulas importadas com sucesso!`)
      setIsPreviewOpen(false)
      fetchSubjectData()
      setImportText('')
      setImportFile(null)
    } catch (error: any) {
      toast.error('Erro ao salvar aulas: ' + error.message)
    }
  }

  const handleDeleteLesson = async (id: string) => {
    if (!confirm('Tem certeza que deseja excluir esta aula?')) return
    try {
      const { error } = await supabase.from('lessons').delete().eq('id', id)
      if (error) throw error
      toast.success('Aula excluída.')
      fetchSubjectData()
    } catch (error: any) {
      toast.error('Erro ao excluir: ' + error.message)
    }
  }

  const handleUpdateLesson = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const { error } = await supabase
        .from('lessons')
        .update({
          lesson_number: editingLesson.lesson_number,
          date: editingLesson.date,
          day: editingLesson.day,
          modality: editingLesson.modality,
          description: editingLesson.description,
          is_exam: editingLesson.is_exam,
          is_presentation: editingLesson.is_presentation,
          is_activity: editingLesson.is_activity,
          is_n1: editingLesson.is_n1,
          weight: editingLesson.weight,
          grade: editingLesson.grade === '' ? null : editingLesson.grade,
          observations: editingLesson.observations
        })
        .eq('id', editingLesson.id)

      if (error) throw error
      toast.success('Aula atualizada.')
      setIsEditDialogOpen(false)
      fetchSubjectData()
    } catch (error: any) {
      toast.error('Erro ao atualizar: ' + error.message)
    }
  }

  const filteredLessons = useMemo(() => {
    return lessons.filter(lesson => {
      const matchesSearch = lesson.description.toLowerCase().includes(searchTerm.toLowerCase())
      const matchesExam = !filters.exam || lesson.is_exam
      const matchesPresentation = !filters.presentation || lesson.is_presentation
      const matchesActivity = !filters.activity || lesson.is_activity
      const matchesN1 = !filters.n1 || lesson.is_n1
      
      return matchesSearch && matchesExam && matchesPresentation && matchesActivity && matchesN1
    })
  }, [lessons, searchTerm, filters])

  if (loading) return (
    <div className="space-y-6">
      <Skeleton className="h-12 w-64" />
      <Skeleton className="h-[400px] w-full" />
    </div>
  )

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{subject.name}</h1>
            <p className="text-muted-foreground">
              {subject.semesters.name} • {subject.day_of_week}
            </p>
          </div>
        </div>
        
        <Dialog>
          <DialogTrigger className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary/90 text-primary-foreground hover:bg-primary shadow-sm h-10 px-4 py-2 gap-2">
            <Sparkles className="h-4 w-4" /> Importar Plano de Ensino
          </DialogTrigger>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-hidden flex flex-col p-0">
            <div className="p-6 overflow-y-auto flex-1">
              <DialogHeader>
                <DialogTitle>Importação Inteligente com IA</DialogTitle>
                <DialogDescription>
                  Cole o texto do plano de ensino ou envie um arquivo PDF para que a IA organize suas aulas automaticamente.
                </DialogDescription>
              </DialogHeader>
              <Tabs defaultValue="text" className="mt-4">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="text" className="gap-2"><FileText className="h-4 w-4" /> Texto</TabsTrigger>
                  <TabsTrigger value="file" className="gap-2"><FileUp className="h-4 w-4" /> PDF</TabsTrigger>
                </TabsList>
                <TabsContent value="text" className="space-y-4 pt-4">
                  <Textarea 
                    placeholder="Cole aqui o conteúdo do plano de ensino..." 
                    className="min-h-[300px] resize-none"
                    value={importText}
                    onChange={(e) => setImportText(e.target.value)}
                  />
                  <Button className="w-full" onClick={handleManualImport} disabled={importing || !importText}>
                    {importing ? 'Processando com IA...' : 'Extrair Aulas'}
                  </Button>
                </TabsContent>
                <TabsContent value="file" className="space-y-4 pt-4">
                  <div className="flex flex-col items-center justify-center border-2 border-dashed rounded-lg p-10 space-y-4">
                    <FileUp className="h-10 w-10 text-muted-foreground opacity-50" />
                    <div className="text-center">
                      <p className="font-medium">Arraste seu PDF ou clique para selecionar</p>
                      <p className="text-xs text-muted-foreground">Tamanho máximo: 10MB</p>
                    </div>
                    <Input 
                      type="file" 
                      accept=".pdf" 
                      className="max-w-[250px]"
                      onChange={(e) => setImportFile(e.target.files?.[0] || null)}
                    />
                  </div>
                  <Button className="w-full" onClick={handleFileUpload} disabled={importing || !importFile}>
                    {importing ? 'Lendo PDF e processando...' : 'Processar PDF com IA'}
                  </Button>
                </TabsContent>
              </Tabs>
            </div>
            <div className="p-4 border-t bg-muted/20 flex justify-end">
               <DialogTrigger className="inline-flex items-center justify-center rounded-lg border border-border bg-background hover:bg-muted hover:text-foreground h-8 px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50">
                 Fechar
               </DialogTrigger>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Tabs defaultValue="schedule">
        <TabsList>
          <TabsTrigger value="schedule">Cronograma</TabsTrigger>
          <TabsTrigger value="performance">Análise de Desempenho</TabsTrigger>
        </TabsList>

        <TabsContent value="schedule" className="space-y-6 pt-4">
          <Card>
            <CardHeader className="pb-3">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <CardTitle>Aulas e Atividades</CardTitle>
                  <CardDescription>Visualize e gerencie seu cronograma acadêmico.</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                    <Input
                      placeholder="Buscar aula..."
                      className="pl-8 w-[200px] md:w-[300px]"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                  <DropdownMenu>
                    <DropdownMenuTrigger className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 border border-input bg-background hover:bg-accent hover:text-accent-foreground h-9 w-9">
                      <Filter className="h-4 w-4" />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <div className="p-2 space-y-2">
                        <div className="flex items-center space-x-2">
                          <Checkbox id="f-exam" checked={filters.exam} onCheckedChange={(val) => setFilters({...filters, exam: !!val})} />
                          <Label htmlFor="f-exam">Provas</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Checkbox id="f-pres" checked={filters.presentation} onCheckedChange={(val) => setFilters({...filters, presentation: !!val})} />
                          <Label htmlFor="f-pres">Apresentações</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Checkbox id="f-act" checked={filters.activity} onCheckedChange={(val) => setFilters({...filters, activity: !!val})} />
                          <Label htmlFor="f-act">Atividades</Label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Checkbox id="f-n1" checked={filters.n1} onCheckedChange={(val) => setFilters({...filters, n1: !!val})} />
                          <Label htmlFor="f-n1">N-1</Label>
                        </div>
                      </div>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[80px]">Nº</TableHead>
                      <TableHead className="w-[120px]">Data</TableHead>
                      <TableHead className="w-[120px]">Modalidade</TableHead>
                      <TableHead>Descrição</TableHead>
                      <TableHead className="w-[150px]">Status/Nota</TableHead>
                      <TableHead className="w-[50px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredLessons.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                          Nenhuma aula encontrada.
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredLessons.map((lesson) => (
                        <TableRow key={lesson.id} className={lesson.is_exam || lesson.is_n1 ? 'bg-primary/5' : ''}>
                          <TableCell className="font-medium">{lesson.lesson_number}</TableCell>
                          <TableCell>
                            <div className="flex flex-col">
                              <span className="text-sm">{lesson.date ? new Date(lesson.date).toLocaleDateString() : 'S/D'}</span>
                              <span className="text-xs text-muted-foreground">{lesson.day}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{lesson.modality}</Badge>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              <p className="text-sm leading-none">{lesson.description}</p>
                              <div className="flex flex-wrap gap-1">
                                {lesson.is_exam && <Badge className="bg-red-100 text-red-700 hover:bg-red-100 border-none text-[10px] h-4">PROVA</Badge>}
                                {lesson.is_presentation && <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 border-none text-[10px] h-4">APRESENTAÇÃO</Badge>}
                                {lesson.is_activity && <Badge className="bg-green-100 text-green-700 hover:bg-green-100 border-none text-[10px] h-4">ATIVIDADE</Badge>}
                                {lesson.is_abp && <Badge className="bg-purple-100 text-purple-700 hover:bg-purple-100 border-none text-[10px] h-4">ABP</Badge>}
                                {lesson.is_n1 && <Badge className="bg-orange-100 text-orange-700 hover:bg-orange-100 border-none text-[10px] h-4">N-1</Badge>}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            {lesson.is_exam || lesson.is_n1 ? (
                              <div className="flex flex-col gap-1">
                                {lesson.grade !== null ? (
                                  <div className="flex items-center gap-2">
                                    <span className="text-sm font-bold">{lesson.grade.toFixed(1)}</span>
                                    <span className="text-[10px] text-muted-foreground">(Peso {lesson.weight})</span>
                                  </div>
                                ) : (
                                  <span className="text-xs text-muted-foreground italic">Pendente</span>
                                )}
                              </div>
                            ) : (
                              <CheckCircle2 className="h-4 w-4 text-muted-foreground/30" />
                            )}
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger className="inline-flex items-center justify-center rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 hover:bg-accent hover:text-accent-foreground h-8 w-8">
                                <MoreVertical className="h-4 w-4" />
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => {
                                  setEditingLesson(lesson)
                                  setIsEditDialogOpen(true)
                                }}>
                                  <Edit2 className="mr-2 h-4 w-4" /> Editar
                                </DropdownMenuItem>
                                <DropdownMenuItem className="text-destructive" onClick={() => handleDeleteLesson(lesson.id)}>
                                  <Trash2 className="mr-2 h-4 w-4" /> Excluir
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="pt-4">
          <PerformanceDashboard lessons={lessons} />
        </TabsContent>
      </Tabs>

      {/* Preview Dialog for AI Import */}
      <Dialog open={isPreviewOpen} onOpenChange={setIsPreviewOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-primary" /> Revisar Importação IA
            </DialogTitle>
            <DialogDescription>
              Confira se a IA interpretou os dados corretamente antes de salvar no banco.
            </DialogDescription>
          </DialogHeader>
          <div className="flex-1 overflow-auto border rounded-md my-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Aula</TableHead>
                  <TableHead>Data</TableHead>
                  <TableHead>Descrição</TableHead>
                  <TableHead>Flags</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {previewLessons.map((l, i) => (
                  <TableRow key={i}>
                    <TableCell>{l.lesson_number}</TableCell>
                    <TableCell>{l.date} ({l.day})</TableCell>
                    <TableCell className="max-w-xs truncate">{l.description}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        {l.is_exam && <Badge variant="destructive" className="h-4 text-[8px]">PROVA</Badge>}
                        {l.is_n1 && <Badge variant="secondary" className="h-4 text-[8px]">N-1</Badge>}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsPreviewOpen(false)}>Cancelar</Button>
            <Button onClick={saveImportedLessons} className="gap-2">
              <FileCheck className="h-4 w-4" /> Salvar {previewLessons.length} Aulas
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Lesson Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Editar Aula/Atividade</DialogTitle>
            <DialogDescription>Ajuste as informações extraídas ou lance sua nota.</DialogDescription>
          </DialogHeader>
          {editingLesson && (
            <form onSubmit={handleUpdateLesson} className="space-y-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Nº Aula</Label>
                  <Input 
                    type="number" 
                    value={editingLesson.lesson_number} 
                    onChange={e => setEditingLesson({...editingLesson, lesson_number: parseInt(e.target.value)})}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Data</Label>
                  <Input 
                    type="date" 
                    value={editingLesson.date} 
                    onChange={e => setEditingLesson({...editingLesson, date: e.target.value})}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Descrição</Label>
                <Textarea 
                  value={editingLesson.description} 
                  onChange={e => setEditingLesson({...editingLesson, description: e.target.value})}
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4 border p-4 rounded-md">
                <div className="space-y-3">
                  <Label className="text-xs font-bold uppercase text-muted-foreground">Marcadores</Label>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="e-exam" checked={editingLesson.is_exam} onCheckedChange={val => setEditingLesson({...editingLesson, is_exam: !!val})} />
                    <Label htmlFor="e-exam">Prova</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox id="e-n1" checked={editingLesson.is_n1} onCheckedChange={val => setEditingLesson({...editingLesson, is_n1: !!val})} />
                    <Label htmlFor="e-n1">Avaliação N-1</Label>
                  </div>
                </div>
                {(editingLesson.is_exam || editingLesson.is_n1) && (
                  <div className="space-y-3">
                    <Label className="text-xs font-bold uppercase text-muted-foreground">Resultado</Label>
                    <div className="space-y-1">
                      <Label htmlFor="grade" className="text-[10px]">Nota Recebida</Label>
                      <Input 
                        id="grade" 
                        type="number" 
                        step="0.1" 
                        placeholder="Ex: 8.5"
                        value={editingLesson.grade ?? ''}
                        onChange={e => setEditingLesson({...editingLesson, grade: e.target.value === '' ? null : parseFloat(e.target.value)})}
                      />
                    </div>
                    <div className="space-y-1">
                      <Label htmlFor="weight" className="text-[10px]">Peso</Label>
                      <Input 
                        id="weight" 
                        type="number" 
                        step="0.1" 
                        value={editingLesson.weight}
                        onChange={e => setEditingLesson({...editingLesson, weight: parseFloat(e.target.value)})}
                      />
                    </div>
                  </div>
                )}
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsEditDialogOpen(false)}>Cancelar</Button>
                <Button type="submit">Salvar Alterações</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
