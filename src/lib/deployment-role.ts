export type DeploymentRole = 'primary' | 'failover' | 'staging'

export const resolveDeploymentRole = (value?: string): DeploymentRole => {
  const role = value?.trim().toLowerCase()
  return role === 'failover' || role === 'staging' ? role : 'primary'
}

export const isFailoverDeployment = (value?: string) =>
  resolveDeploymentRole(value) === 'failover'
