'use strict';
const { Model, Sequelize } = require('sequelize');

module.exports = (sequelize, DataTypes) => {
  class HealthCheck extends Model {}

  HealthCheck.init(
    {
      check_id: {
        type: DataTypes.BIGINT,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      check_datetime: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'), 
      },
    },
    {
      sequelize,
      modelName: 'HealthCheck',     // internal model name
      tableName: 'health_checks',   // actual DB table
      timestamps: false,            // no createdAt/updatedAt
      freezeTableName: true,        // don’t pluralize
    }
  );

  return HealthCheck;
};
