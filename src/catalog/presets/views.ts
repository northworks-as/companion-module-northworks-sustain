import { LIVE_VIEWS, LIVE_VIEW_LABELS, type LiveView } from '../constants.js'
import type { IconName, PresetDef } from '../types.js'
import { fb, icon } from './helpers.js'

const VIEW_ICONS: Record<LiveView, IconName> = {
	workspace: 'dashboard',
	session: 'view_column',
	click: 'timer',
	pad: 'piano',
	performance: 'view_timeline',
	monitor: 'monitor',
}

export const VIEW_PRESETS: PresetDef[] = LIVE_VIEWS.map((view) => ({
	id: `view_${view}`,
	name: `View: ${LIVE_VIEW_LABELS[view]}`,
	description: `Show the ${LIVE_VIEW_LABELS[view]} view in Live. Lit while it shows.`,
	group: 'view',
	category: 'views',
	section: 'views',
	look: { kind: 'button', hue: 'neutral', label: LIVE_VIEW_LABELS[view], icon: icon(VIEW_ICONS[view], 'neutral') },
	press: [{ actionId: 'view_switch', options: { view } }],
	feedbacks: [fb('view_active', 'active', { view })],
}))
