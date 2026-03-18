import { Question } from './types'

export const QUESTIONS: Question[] = [
  {
    id: 1,
    category: 'PROCESO',
    text: '¿Cómo describirías el flujo de trabajo de una tarea típica en tu día a día? ¿Qué pasos sigues desde que recibes una solicitud hasta que la completas?',
    predefinedProbe: '¿Cuánto tiempo aproximadamente te lleva completar ese proceso de principio a fin, y con qué frecuencia lo realizas durante la semana?'
  },
  {
    id: 2,
    category: 'PROCESO',
    text: '¿Qué tareas o actividades realizas de forma repetitiva en tu trabajo? ¿Hay pasos que sientes que podrías hacer "con los ojos cerrados" porque siempre son iguales?',
    predefinedProbe: '¿Qué tan estandarizado está ese proceso? ¿Siempre sigue los mismos pasos o hay variaciones dependiendo del caso?'
  },
  {
    id: 3,
    category: 'HERRAMIENTAS',
    text: '¿Qué herramientas, sistemas o aplicaciones utilizas con mayor frecuencia en tu trabajo? ¿Cómo interactúan entre sí estas herramientas?',
    predefinedProbe: '¿Hay alguna herramienta que sientas que no se integra bien con las demás y que te obliga a hacer trabajo manual para trasladar información de un sistema a otro?'
  },
  {
    id: 4,
    category: 'FRICCIONES',
    text: '¿Cuáles son los principales cuellos de botella o puntos de fricción en tu trabajo? ¿Qué es lo que más te frena o te genera frustración en tu día a día?',
    predefinedProbe: '¿Con qué frecuencia ocurre ese problema y cuánto tiempo pierdes cada vez que sucede?'
  },
  {
    id: 5,
    category: 'FRICCIONES',
    text: '¿Hay tareas que sientes que consumen demasiado tiempo en comparación con el valor que generan? ¿Qué actividades harías diferente si pudieras?',
    predefinedProbe: '¿Qué te impide cambiar esa situación actualmente? ¿Es un tema de herramientas, procesos, aprobaciones o algo más?'
  },
  {
    id: 6,
    category: 'FRICCIONES',
    text: '¿Con qué frecuencia tienes que buscar información en múltiples fuentes o sistemas para poder completar una tarea? ¿Cómo manejas esa dispersión de información?',
    predefinedProbe: '¿Qué tan difícil es encontrar la información correcta cuando la necesitas? ¿Alguna vez has tomado decisiones con información incompleta por no poder localizarla a tiempo?'
  },
  {
    id: 7,
    category: 'DATOS',
    text: '¿Cómo manejas los datos e información en tu trabajo? ¿Generas reportes, consolidas información de distintas fuentes o alimentas bases de datos con regularidad?',
    predefinedProbe: '¿Qué tan manual es ese proceso de consolidación o reporte? ¿Cuánto tiempo te toma preparar esa información y con qué periodicidad lo haces?'
  },
  {
    id: 8,
    category: 'DATOS',
    text: '¿Qué tipo de análisis o revisiones de información realizas frecuentemente? ¿Hay patrones o tendencias que buscas identificar de forma recurrente en los datos que manejas?',
    predefinedProbe: '¿Actualmente tienes visibilidad en tiempo real de esos indicadores o tienes que esperar a que alguien prepare un reporte para poder tomar decisiones?'
  },
  {
    id: 9,
    category: 'IMPACTO',
    text: 'Si pudieras eliminar o automatizar una tarea de tu trabajo, ¿cuál sería y por qué? ¿Qué impacto tendría eso en tu productividad o en la de tu equipo?',
    predefinedProbe: '¿Podrías estimar cuántas horas a la semana recuperarías tú o tu equipo si esa tarea estuviera automatizada? ¿En qué actividades de mayor valor invertirías ese tiempo?'
  },
  {
    id: 10,
    category: 'IMPACTO',
    text: '¿Hay errores o inconsistencias que ocurren con frecuencia en tu área de trabajo? ¿Cuál es el costo o consecuencia de esos errores para el negocio?',
    predefinedProbe: '¿Esos errores suelen ocurrir en pasos manuales del proceso? ¿Existe algún mecanismo de validación o control actualmente para detectarlos?'
  },
  {
    id: 11,
    category: 'ADOPCIÓN IA',
    text: '¿Actualmente utilizas alguna herramienta de inteligencia artificial o automatización en tu trabajo, ya sea de forma oficial o por iniciativa propia? ¿Cómo la usas?',
    predefinedProbe: '¿Qué tan satisfecho estás con los resultados que obtienes de esas herramientas? ¿Hay algo que te gustaría que hicieran mejor o de forma diferente?'
  },
  {
    id: 12,
    category: 'ADOPCIÓN IA',
    text: '¿Qué tan abierto estarías a incorporar herramientas de IA o automatización en tu flujo de trabajo? ¿Qué condiciones o garantías necesitarías para adoptarlas con confianza?',
    predefinedProbe: '¿Cuál sería tu mayor preocupación al adoptar una solución de IA en tu área: la precisión de los resultados, la seguridad de los datos, el aprendizaje de la herramienta, o algo más?'
  }
]
