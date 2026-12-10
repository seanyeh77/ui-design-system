import * as UI from '../../index';

export default { title: 'Data/StatEquation', component: UI.StatEquation };

export const Default = {
  render: () => (
    <div style={{ padding: 20 }}>
      <UI.Page>
        <UI.Grid columns={2}>
          <UI.Card title="本月">
            <UI.StatEquation
              label="結餘"
              format="money"
              terms={[
                { label: '收入', value: 85000 },
                { label: '支出', value: 62300, op: '-' },
              ]}
            />
          </UI.Card>
          <UI.Card title="名額">
            <UI.StatEquation
              label="剩餘名額"
              unit="人"
              terms={[
                { label: '上限', value: 120 },
                { label: '候補遞補', value: 6 },
                { label: '已報名', value: 98, op: '-' },
              ]}
            />
          </UI.Card>
        </UI.Grid>
      </UI.Page>
    </div>
  ),
};
