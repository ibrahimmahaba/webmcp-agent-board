import { teamMembers } from '../../../services/teamService';
import { defineTool, success } from '../../defineTool';
import { emptyInput, emptySchema } from '../../schemas';
import { toolNames } from '../../toolNames';

export const getTeamMembersTool = defineTool({
  name: toolNames.getTeamMembers,
  description: 'List team member IDs, names, and roles. Use to resolve an assignee from a name.',
  inputSchema: emptySchema,
  input: emptyInput,
  annotations: { readOnlyHint: true },
  run() {
    return success('Retrieved the project team.', {
      members: teamMembers.map(({ id, name, role }) => ({ id, name, role })),
    });
  },
});
