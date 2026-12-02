import beniOurain from './assets/kleinanzeigen-3285673546.webp'
import { kleinanzeigenLink } from './listing.mjs'

// Original listing photograph. Corner coordinates exclude the background and fringes.
const references={
  '3285673546':{image:beniOurain,quad:[[.220,.102],[.785,.109],[.792,.736],[.235,.760]],rotate:true},
}

export function listingPhoto(url){
  return references[kleinanzeigenLink(url)?.id]??null
}
