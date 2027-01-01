import getSystem from '@/utils/get-system'
const OS = getSystem()

// default theme setting
export const defaultTheme = {
  primary_color: '#257DE0',
  secondary_color: '#FC9B76',
  primary_text: '#111111',
  secondary_text: '#5F5F5F',
  info_color: '#257DE0',
  error_color: '#C62828',
  warning_color: '#FF9500',
  success_color: '#00751A',
  background_color: '#FFFFFF',
  font_family: `-apple-system, BlinkMacSystemFont,"Microsoft YaHei UI", "Microsoft YaHei", Roboto, "Helvetica Neue", Arial, sans-serif, "Apple Color Emoji"${
    OS === 'windows' ? ', twemoji mozilla' : ''
  }`,
}

// dark mode
export const defaultDarkTheme = {
  ...defaultTheme,
  primary_color: '#338CED',
  secondary_color: '#FF9F0A',
  primary_text: '#F2F2F2',
  background_color: '#141414',
  secondary_text: '#A3A3A3',
  info_color: '#338CED',
  error_color: '#FF7B76',
  warning_color: '#FF9F0A',
  success_color: '#36C94D',
}
