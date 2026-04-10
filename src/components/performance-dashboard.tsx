'use client'

import { useMemo } from 'react'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell
} from 'recharts'
import { 
  TrendingUp, 
  Award, 
  Target, 
  BookOpen, 
  Calendar,
  ChevronUp,
  ChevronDown
} from 'lucide-react'
import { Badge } from '@/components/ui/badge'

interface PerformanceDashboardProps {
  lessons: any[]
}

export function PerformanceDashboard({ lessons }: PerformanceDashboardProps) {
  const stats = useMemo(() => {
    // 1. Filtrar provas e N-1 que possuem nota
    const exams = lessons.filter(l => l.is_exam && !l.is_n1 && l.grade !== null)
    const n1Exam = lessons.find(l => l.is_n1 && l.grade !== null)
    
    // 2. Coletar todas as notas das provas comuns
    let examGrades = exams.map(e => ({ id: e.id, grade: e.grade }))
    
    let n1Replaced = false
    let originalMinGrade = null

    // 3. Aplicar Lógica N-1
    if (n1Exam && examGrades.length > 0) {
      // Encontrar a menor nota
      const minGradeObj = examGrades.reduce((prev, curr) => (prev.grade < curr.grade) ? prev : curr)
      originalMinGrade = minGradeObj.grade

      if (n1Exam.grade > minGradeObj.grade) {
        // Substituir na lista para o cálculo da média
        examGrades = examGrades.map(eg => 
          eg.id === minGradeObj.id ? { id: eg.id, grade: n1Exam.grade } : eg
        )
        n1Replaced = true
      }
    }

    const totalGrades = examGrades.length
    const average = totalGrades > 0 
      ? examGrades.reduce((acc, curr) => acc + curr.grade, 0) / totalGrades 
      : 0

    const maxGrade = totalGrades > 0 ? Math.max(...examGrades.map(g => g.grade)) : 0
    const minGrade = totalGrades > 0 ? Math.min(...examGrades.map(g => g.grade)) : 0

    // Próximas avaliações
    const pendingExams = lessons
      .filter(l => (l.is_exam || l.is_n1) && l.grade === null)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())

    // Dados para o gráfico de evolução
    const chartData = lessons
      .filter(l => (l.is_exam || l.is_n1) && l.grade !== null)
      .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .map(l => ({
        name: new Date(l.date).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
        nota: l.grade,
        tipo: l.is_n1 ? 'N-1' : 'Prova'
      }))

    return {
      average,
      maxGrade,
      minGrade,
      totalExams: exams.length,
      pendingExams: pendingExams.length,
      nextExam: pendingExams[0],
      n1Replaced,
      originalMinGrade,
      chartData
    }
  }, [lessons])

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-primary/5 border-primary/20">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Média Atual</CardTitle>
            <TrendingUp className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-primary">{stats.average.toFixed(2)}</div>
            {stats.n1Replaced && (
              <p className="text-[10px] text-green-600 font-medium flex items-center gap-1 mt-1">
                <ChevronUp className="h-3 w-3" /> N-1 aplicada (Substituiu {stats.originalMinGrade})
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Maior Nota</CardTitle>
            <Award className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.maxGrade.toFixed(1)}</div>
            <p className="text-xs text-muted-foreground">Melhor desempenho</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avaliações</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalExams}</div>
            <p className="text-xs text-muted-foreground">{stats.pendingExams} pendentes</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Progresso</CardTitle>
            <BookOpen className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {lessons.length > 0 
                ? Math.round((lessons.filter(l => new Date(l.date) < new Date()).length / lessons.length) * 100)
                : 0}%
            </div>
            <p className="text-xs text-muted-foreground">Semestre concluído</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 md:grid-cols-7">
        <Card className="md:col-span-4">
          <CardHeader>
            <CardTitle>Evolução de Notas</CardTitle>
            <CardDescription>Acompanhe seu desempenho ao longo do tempo.</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px] pl-2">
            {stats.chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={stats.chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.3} />
                  <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis domain={[0, 10]} fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip 
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="nota" 
                    stroke="hsl(var(--primary))" 
                    strokeWidth={3} 
                    dot={{ r: 4, fill: 'hsl(var(--primary))' }}
                    activeDot={{ r: 6 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="flex h-full items-center justify-center text-muted-foreground italic">
                Nenhuma nota lançada para exibir o gráfico.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="md:col-span-3">
          <CardHeader>
            <CardTitle>Próximas Provas</CardTitle>
            <CardDescription>Fique atento às datas importantes.</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {stats.pendingExams > 0 ? (
                lessons
                  .filter(l => (l.is_exam || l.is_n1) && l.grade === null)
                  .slice(0, 4)
                  .map((exam) => (
                    <div key={exam.id} className="flex items-center gap-4 rounded-lg border p-3">
                      <div className="flex flex-col items-center justify-center rounded-md bg-muted px-2 py-1 min-w-[50px]">
                        <span className="text-[10px] uppercase font-bold text-muted-foreground">
                          {new Date(exam.date).toLocaleDateString('pt-BR', { month: 'short' }).replace('.', '')}
                        </span>
                        <span className="text-lg font-bold">
                          {new Date(exam.date).getDate()}
                        </span>
                      </div>
                      <div className="flex-1 space-y-1">
                        <p className="text-sm font-medium leading-none">{exam.description}</p>
                        <div className="flex items-center gap-2">
                          <Badge variant="outline" className="text-[10px] h-4">
                            {exam.is_n1 ? 'N-1' : 'PROVA'}
                          </Badge>
                          <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                            <Calendar className="h-3 w-3" /> {exam.day}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))
              ) : (
                <div className="text-center py-8">
                  <div className="rounded-full bg-green-100 p-3 w-12 h-12 flex items-center justify-center mx-auto mb-3">
                    <Award className="h-6 w-6 text-green-600" />
                  </div>
                  <p className="text-sm font-medium">Tudo em dia!</p>
                  <p className="text-xs text-muted-foreground">Nenhuma prova pendente cadastrada.</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
