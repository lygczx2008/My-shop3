/**
 * 数据库初始化和操作封装
 */

const ENV = require('./config');
const { checkPermission, filterFields } = require('./permissions');

class DatabaseManager {
  constructor(db) {
    this.db = db;
    this.collections = {};
    this.initCollections();
  }
  
  /**
   * 初始化数据库集合
   */
  initCollections() {
    Object.keys(ENV.DATABASE).forEach(key => {
      const collectionName = ENV.DATABASE[key];
      this.collections[key] = this.db.collection(collectionName);
    });
  }
  
  /**
   * 获取集合
   */
  getCollection(name) {
    return this.collections[name] || this.db.collection(name);
  }
  
  /**
   * 创建文档
   */
  async create(collectionName, data, user = {}) {
    try {
      // 权限检查
      const permission = checkPermission(user, collectionName, 'create', data);
      if (!permission.allowed) {
        throw new Error(`创建权限被拒绝: ${permission.reason}`);
      }
      
      // 添加系统字段
      const docData = {
        ...data,
        createTime: new Date(),
        updateTime: new Date(),
        createUserId: user.openId || user._id || 'system'
      };
      
      // 字段过滤
      const filteredData = this.filterDocumentData(docData, user, collectionName, permission.scope);
      
      const result = await this.getCollection(collectionName).add({
        data: filteredData
      });
      
      return {
        success: true,
        id: result._id,
        data: filteredData
      };
      
    } catch (error) {
      console.error(`创建文档失败 [${collectionName}]:`, error);
      throw error;
    }
  }
  
  /**
   * 查询文档
   */
  async find(collectionName, query = {}, options = {}, user = {}) {
    try {
      // 权限检查
      const permission = checkPermission(user, collectionName, 'read', query);
      if (!permission.allowed) {
        throw new Error(`查询权限被拒绝: ${permission.reason}`);
      }
      
      let dbQuery = this.getCollection(collectionName);
      
      // 处理查询条件
      if (Object.keys(query).length > 0) {
        dbQuery = dbQuery.where(query);
      }
      
      // 处理选项
      if (options.limit) {
        dbQuery = dbQuery.limit(options.limit);
      }
      
      if (options.skip) {
        dbQuery = dbQuery.skip(options.skip);
      }
      
      if (options.orderBy) {
        const { field, direction = 'asc' } = options.orderBy;
        dbQuery = dbQuery.orderBy(field, direction);
      }
      
      const result = await dbQuery.get();
      
      // 字段过滤
      const filteredData = result.data.map(item => 
        this.filterDocumentData(item, user, collectionName, permission.scope)
      );
      
      return {
        success: true,
        data: filteredData,
        total: result.data.length
      };
      
    } catch (error) {
      console.error(`查询文档失败 [${collectionName}]:`, error);
      throw error;
    }
  }
  
  /**
   * 查询单个文档
   */
  async findById(collectionName, id, user = {}) {
    try {
      // 权限检查
      const permission = checkPermission(user, collectionName, 'read');
      if (!permission.allowed) {
        throw new Error(`查询权限被拒绝: ${permission.reason}`);
      }
      
      const result = await this.getCollection(collectionName).doc(id).get();
      
      // 检查所有权（如果需要）
      if (permission.scope === 'owner') {
        const data = result.data;
        if (data.userId !== user.openId && data.userId !== user._id) {
          throw new Error('无权访问该文档');
        }
      }
      
      // 字段过滤
      const filteredData = this.filterDocumentData(result.data, user, collectionName, permission.scope);
      
      return {
        success: true,
        data: filteredData
      };
      
    } catch (error) {
      console.error(`查询单个文档失败 [${collectionName}]:`, error);
      throw error;
    }
  }
  
  /**
   * 更新文档
   */
  async update(collectionName, id, data, user = {}) {
    try {
      // 先获取原文档进行权限检查
      const originalDoc = await this.getCollection(collectionName).doc(id).get();
      
      // 权限检查
      const permission = checkPermission(user, collectionName, 'update', originalDoc.data);
      if (!permission.allowed) {
        throw new Error(`更新权限被拒绝: ${permission.reason}`);
      }
      
      // 准备更新数据
      const updateData = {
        ...data,
        updateTime: new Date(),
        updateUserId: user.openId || user._id || 'system'
      };
      
      // 字段过滤
      const filteredData = this.filterDocumentData(updateData, user, collectionName, permission.scope);
      
      const result = await this.getCollection(collectionName).doc(id).update({
        data: filteredData
      });
      
      return {
        success: true,
        updated: result.stats.updated,
        data: filteredData
      };
      
    } catch (error) {
      console.error(`更新文档失败 [${collectionName}]:`, error);
      throw error;
    }
  }
  
  /**
   * 删除文档
   */
  async delete(collectionName, id, user = {}) {
    try {
      // 先获取原文档进行权限检查
      const originalDoc = await this.getCollection(collectionName).doc(id).get();
      
      // 权限检查
      const permission = checkPermission(user, collectionName, 'delete', originalDoc.data);
      if (!permission.allowed) {
        throw new Error(`删除权限被拒绝: ${permission.reason}`);
      }
      
      const result = await this.getCollection(collectionName).doc(id).remove();
      
      return {
        success: true,
        deleted: result.stats.removed
      };
      
    } catch (error) {
      console.error(`删除文档失败 [${collectionName}]:`, error);
      throw error;
    }
  }
  
  /**
   * 统计文档数量
   */
  async count(collectionName, query = {}, user = {}) {
    try {
      // 权限检查
      const permission = checkPermission(user, collectionName, 'read', query);
      if (!permission.allowed) {
        throw new Error(`统计权限被拒绝: ${permission.reason}`);
      }
      
      let dbQuery = this.getCollection(collectionName);
      
      if (Object.keys(query).length > 0) {
        dbQuery = dbQuery.where(query);
      }
      
      const result = await dbQuery.count();
      
      return {
        success: true,
        total: result.total
      };
      
    } catch (error) {
      console.error(`统计文档数量失败 [${collectionName}]:`, error);
      throw error;
    }
  }
  
  /**
   * 过滤文档数据
   */
  filterDocumentData(data, user, collectionName, scope = 'public') {
    return filterFields(data, user, collectionName, scope);
  }
  
  /**
   * 批量操作
   */
  async batch(operations) {
    try {
      const batch = this.db.batch();
      
      operations.forEach(op => {
        const { type, collection, id, data } = op;
        const coll = this.getCollection(collection);
        
        switch (type) {
          case 'create':
            batch.add({ data });
            break;
          case 'update':
            batch.doc(id).update({ data });
            break;
          case 'delete':
            batch.doc(id).remove();
            break;
        }
      });
      
      const result = await batch.commit();
      
      return {
        success: true,
        inserted: result.inserted,
        updated: result.updated,
        deleted: result.deleted
      };
      
    } catch (error) {
      console.error('批量操作失败:', error);
      throw error;
    }
  }
  
  /**
   * 事务操作
   */
  async transaction(callback) {
    try {
      return await this.db.runTransaction(callback);
    } catch (error) {
      console.error('事务操作失败:', error);
      throw error;
    }
  }
}

module.exports = DatabaseManager;