import * as UI from '../../index';
import Preview from './TimeControl.preview';

export default { title: 'Data/TimeControl', component: UI.TimeControl };

export const Default = { render: () => <Preview /> };

/** size="small": 32 px buttons. */
export const Small = {
  render: () => (
    <UI.TimeControl size="small" time={new Date(2026, 10, 20, 16, 24)} replaying onReplayChange={() => {}} onNow={() => {}} status="回放中：14:10 起的紀錄。" />
  ),
};
