import { inject, onBeforeUnmount, type ShallowRef } from 'vue'

export type NavbarBackHandler = () => void

// shows the back arrow in the bill process navbar while the calling component is mounted
export const useNavbarBack = (handler: NavbarBackHandler): void => {
  const navbarBack = inject('navbarBack') as ShallowRef<NavbarBackHandler | null>
  navbarBack.value = handler
  onBeforeUnmount(() => {
    // the next step may have set its own handler already
    if (navbarBack.value === handler) {
      navbarBack.value = null
    }
  })
}
