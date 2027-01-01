import { createContext, use } from 'react'

export const PlacePickerContext = createContext<(route: string) => void>(
  () => {},
)

/** Opens the sheet that changes the place a route leaves from. */
export const usePlacePicker = () => use(PlacePickerContext)
