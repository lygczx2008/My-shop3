// 星级评分组件
Component({
  properties: {
    // 评分数值 (0-5)
    rating: {
      type: Number,
      value: 0,
      observer: function(newVal) {
        this.updateStars(newVal);
      }
    },
    // 是否显示评分数值
    showScore: {
      type: Boolean,
      value: false
    },
    // 星星大小
    size: {
      type: String,
      value: '28rpx'
    },
    // 最大星星数
    maxStars: {
      type: Number,
      value: 5
    },
    // 是否可交互
    interactive: {
      type: Boolean,
      value: false
    }
  },

  data: {
    stars: [],
    displayRating: 0
  },

  lifetimes: {
    attached() {
      this.updateStars(this.data.rating);
    }
  },

  methods: {
    /**
     * 更新星星显示
     */
    updateStars(rating) {
      const maxStars = this.data.maxStars;
      const validRating = Math.max(0, Math.min(rating, maxStars));
      
      // 生成星星数组
      const stars = [];
      for (let i = 1; i <= maxStars; i++) {
        const starValue = i - 0.5;
        stars.push({
          index: i,
          filled: i <= validRating,
          half: validRating > starValue && validRating < i
        });
      }
      
      this.setData({
        stars: stars,
        displayRating: validRating
      });
      
      console.log(`星级更新: ${validRating}星, 显示${stars.filter(s => s.filled).length}颗实心星, ${stars.filter(s => s.half).length}颗半星`);
    },

    /**
     * 点击星星
     */
    onStarTap(e) {
      if (!this.data.interactive) return;
      
      const index = e.currentTarget.dataset.index;
      const newRating = index;
      
      this.triggerEvent('change', {
        rating: newRating
      });
      
      this.updateStars(newRating);
    },

    /**
     * 获取星星样式类
     */
    getStarClass(star) {
      let className = 'star-icon';
      
      if (star.filled) {
        className += ' star-filled';
      } else {
        className += ' star-empty';
      }
      
      if (star.half) {
        className += ' star-half';
      }
      
      if (this.data.interactive) {
        className += ' star-interactive';
      }
      
      return className;
    }
  }
});