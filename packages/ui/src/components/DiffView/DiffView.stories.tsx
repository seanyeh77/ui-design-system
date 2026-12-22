import * as UI from '../../index';
import Preview, { before, after } from './DiffView.preview';

export default { title: 'Data/DiffView', component: UI.DiffView };

export const Default = { render: () => <Preview /> };

/** One merged column with two line-number columns, at any width. */
export const Unified = {
  render: () => (
    <div style={{ maxWidth: 480 }}>
      <UI.DiffView fileName="sum.c" oldLabel="第 3 次送出" newLabel="第 4 次送出" oldText={before} newText={after} />
    </div>
  ),
};

/** Against a sample answer, side by side, without syntax colours. */
export const SplitPlain = {
  render: () => (
    <UI.DiffView layout="split" highlight={false} oldLabel="範例答案" newLabel="你的送出" oldText={'3\n1 2 3\n6\n'} newText={'3\n1 2 3\n7\nextra\n'} />
  ),
};

/** No difference: the whole file folds behind one bar. */
export const Same = {
  render: () => <UI.DiffView fileName="sum.c" oldLabel="第 3 次送出" newLabel="第 4 次送出" oldText={before} newText={before} />,
};
