/**
 * Runs the task while no other tab of this site runs a task with the same name.
 * Web Locks need a secure context; without them the task simply runs.
 */
export async function withCrossTabLock<T>(name: string, task: () => Promise<T>): Promise<T> {
  if (!('locks' in navigator)) {
    return task()
  }

  return navigator.locks.request(name, task)
}
