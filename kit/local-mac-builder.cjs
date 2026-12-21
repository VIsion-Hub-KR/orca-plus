const orca = require('./source/config/electron-builder.config.cjs')
module.exports = {
  ...orca,
  appId: 'com.visionhub.orca-widths',
  productName: 'Orca Widths',
  protocols: [{ name: 'Orca Widths', schemes: ['orca-widths'] }]
}
