export default {
  workspace: {
    name: 'Workspace',
    picture: 'https://www.google.com',
    owner: '5e8b1e4d7e9d6a0017a5f0a1',
    members: ['5e8b1e4d7e9d6a0017a5f0a1', '5e8b1e4d7e9d6a0017a5f0a2'],
    inviteIds: [
      {
        uuid: '5e8b1e4d7e9d6a0017a5f0a1',
        email: 'hi@me.com',
        role: 'lawyer'
      },
      {
        uuid: '5e8b1e4d7e9d6a0017a5f0a2',
        email: 'hello@jaguar.com',
        role: 'admin'
      }
    ]
  },
  workspacePost: {
    workspaceName: 'Workspace',
    workspacePicture: 'https://www.google.com',
    workspaceInvitees: [
      {
        email: 'asd@asd.com',
        role: 'lawyer',
        inviteId: '5e8b1e4d7e9d6a0017a5f0a1'
      }
    ]
  }
};
