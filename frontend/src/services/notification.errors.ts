export class NotificationAuthenticationError extends Error {
  constructor(message = 'You must be signed in to access notifications') {
    super(message)
    this.name = 'NotificationAuthenticationError'
  }
}
