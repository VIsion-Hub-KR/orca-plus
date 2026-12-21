const orca = require('./source/config/electron-builder.config.cjs')
module.exports = {
  ...orca,
  appId: 'com.visionhub.orca-widths',
  productName: 'Orca+',
  protocols: [{ name: 'Orca+', schemes: ['orca-widths'] }]
}
