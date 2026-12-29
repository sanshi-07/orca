import type { BotTemplate } from '../create/bot-templates'

export const BOT_TEMPLATES_VIDEO: readonly BotTemplate[] = [
  {
    id: 'video-producer',
    category: 'video',
    name: 'Video producer',
    line: 'Turns an episode brief into a finished vertical video.',
    firstChat:
      'Give me an episode brief. I write plan.md, generate the voiceover and images, build composition/index.html, verify it, and render an MP4. I report the output path, duration, canvas and verify result.',
    mascot: 'G1',
    watches: 'Episode briefs and brand assets',
    does: 'Writes plan.md, generates media, builds the composition, verifies it and renders the MP4.',
    reports: 'Here, with the MP4 path, duration, canvas and verify result',
    connectors: [],
    schedules: [],
    events: [],
    skills: ['video-pipeline'],
    example: [
      'ep-0001: 4s vertical video, voiceover 2.7s, verify PASS 0E/2W.',
      'renders/2026-12-09T06-00-28-737Z.mp4 · 1080×1920 · 4.0s.'
    ]
  }
]
