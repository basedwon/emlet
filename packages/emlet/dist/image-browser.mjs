// Explicit browser Image package boundary, loaded only by an Image operation.

function unavailable(error) {
  const missingCapability = ['ERR_MODULE_NOT_FOUND', 'MODULE_NOT_FOUND']
    .includes(error?.code) && /Cannot find package ['"]@emlet\/image['"]/
      .test(error.message) || error?.name === 'TypeError' &&
    /Failed to resolve module specifier ['"]@emlet\/image['"]/
      .test(error.message)
  if (!missingCapability) throw error
  throw Object.assign(new Error('Emlet Image is unavailable; deploy the ' +
    'matching @emlet/image capability explicitly'), {
    code: 'ERR_EMLET_IMAGE_UNAVAILABLE',
  })
}

export async function openImage(options) {
  try {
    const name = '@emlet/image'
    const capability = await import(/* @vite-ignore */ name)
    return capability.openImage(options)
  } catch (error) {
    unavailable(error)
  }
}
