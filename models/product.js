// models/product.js
'use strict';
module.exports = (sequelize, DataTypes) => {
  const Product = sequelize.define(
    'Product',
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      name: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      description: {
        type: DataTypes.STRING,
      },
      sku: {
        type: DataTypes.STRING,
        allowNull: false,
        unique: true,
      },
      manufacturer: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      quantity: {
        type: DataTypes.INTEGER,
        allowNull: false,
        validate: {
          min: 0,
        },
      },
      date_added: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      date_last_updated: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW,
      },
      owner_user_id: {
        type: DataTypes.UUID,
        allowNull: false,
      },
    },
    {
      tableName: 'products',
      timestamps: false, // we handle date fields manually
    }
  );

  Product.associate = (models) => {
    Product.belongsTo(models.User, {
      foreignKey: 'owner_user_id',
      as: 'owner',
    });
  };

  return Product;
};
