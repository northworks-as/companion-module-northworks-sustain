import { Regex, type SomeCompanionConfigField } from '@companion-module/base'

export type ModuleConfig = {
	host: string
	port: number
	pin: string
}

export function GetConfigFields(): SomeCompanionConfigField[] {
	return [
		{
			type: 'static-text',
			id: 'info',
			label: 'Connection',
			width: 12,
			value:
				'Use the host and port from sustain → Settings → OSC → Remote control. Prefer the machine’s LAN address. TCP only (status subscribe).',
		},
		{
			type: 'textinput',
			id: 'host',
			label: 'Host',
			width: 8,
			default: '127.0.0.1',
			regex: Regex.HOSTNAME,
		},
		{
			type: 'number',
			id: 'port',
			label: 'Port',
			width: 4,
			min: 1,
			max: 65535,
			default: 53100,
		},
		{
			type: 'textinput',
			id: 'pin',
			label: 'PIN',
			width: 4,
			default: '',
			tooltip: '4–8 digit PIN from sustain Settings → OSC',
		},
	]
}
