(function ($) {
  "use strict";
  Drupal.behaviors.simple_recaptcha_buttons = {
    attach: function (context, drupalSettings) {
      function recaptchaButtons(formIds) {
        for(let formId in formIds) {
          const $form = $('form[data-recaptcha-id="' + formId + '"]');
          // Count submit buttons inside of form
          // if there's only 1 submit we're good to go.
          let count = $form.find('input[type="submit"]').length;
          if(count === 1) {
            $form.find('[type="submit"]').addClass('simple-recaptcha-submit');
            continue;
          }

          // Lookup for FAPI primary button ( '#button_type' => 'primary' )
          // @see https://www.drupal.org/node/1848288
          const $primary = $form.find('.button--primary');
          if($primary.length > 0) {
            $form.find('.button--primary').addClass('simple-recaptcha-submit');
            continue;
          }

          // Fallback - last available submit element.
          $form.find('[type="submit"]').last().addClass('simple-recaptcha-submit');

        }
      }
      if (typeof drupalSettings.simple_recaptcha !== 'undefined') {
        recaptchaButtons(drupalSettings.simple_recaptcha.form_ids);
      }

      if (typeof drupalSettings.simple_recaptcha_v3 !== 'undefined') {
        recaptchaButtons(drupalSettings.simple_recaptcha_v3.forms);
      }

    }
  }
})(jQuery);
;
(function ($) {
  "use strict";
  Drupal.behaviors.simple_recaptcha = {
    attach: function (context, drupalSettings) {
      // Grab form IDs from settings and loop through them.
      if (typeof drupalSettings.simple_recaptcha !== 'undefined' && typeof drupalSettings.simple_recaptcha.form_ids !== 'undefined') {
        for (let formId in drupalSettings.simple_recaptcha.form_ids) {
          const $form = $('form[data-recaptcha-id="' + formId + '"]');

          $form.once("simple-recaptcha").each(function () {
            // Disable submit buttons on form.
            const $submit = $form.find('.simple-recaptcha-submit');
            $submit.attr("data-disabled", "true");
            $submit.attr('data-html-form-id', $form.attr("id"));
            const formHtmlId = $form.attr("id");
            const captchas = [];

            // AJAX forms - add submit handler to form.beforeSend.
            // Update Drupal.Ajax.prototype.beforeSend only once.
            if (typeof Drupal.Ajax !== 'undefined' && typeof Drupal.Ajax.prototype.beforeSubmitSimpleRecaptchaOriginal === 'undefined') {
              Drupal.Ajax.prototype.beforeSubmitSimpleRecaptchaOriginal = Drupal.Ajax.prototype.beforeSubmit;
              Drupal.Ajax.prototype.beforeSubmit = function (form_values, element_settings, options) {
                let currentFormIsRecaptcha = form_values.find(function (form_id) {
                  return form_id.value === formId;
                });
                if (typeof currentFormIsRecaptcha !== 'undefined') {
                  let $element = $(this.element);
                  let isFormActions = $element
                      .closest('.form-actions').length;
                  let token = $form.find('input[name="simple_recaptcha_token"]').val();
                  if (isFormActions && (typeof token === 'undefined' || token === '')) {
                    this.ajaxing = false;
                    return false;
                  }
                }
                return this.beforeSubmitSimpleRecaptchaOriginal.apply(this, arguments);
              }
            }

            $submit.on("click", function (e) {
              if ($(this).attr("data-disabled") === "true") {
                // Get HTML IDs for further processing.
                const formHtmlId = $form.attr("id");

                // Find captcha wrapper.
                const $captcha = $(this).closest("form").find(".recaptcha-wrapper");

                // If it is a first submission of that form, render captcha widget.
                if ($captcha.length && typeof captchas[formHtmlId] === 'undefined') {
                  captchas[formHtmlId] = grecaptcha.render($captcha.attr("id"), {
                    sitekey: drupalSettings.simple_recaptcha.sitekey
                  });
                  $captcha.fadeIn();
                  $captcha.addClass('recaptcha-visible');
                  e.preventDefault();
                }
                else {
                  // Check reCaptcha response.
                  const response = grecaptcha.getResponse(captchas[formHtmlId]);

                  // Verify reCaptcha response.
                  if (typeof response !== 'undefined' && response.length) {
                    e.preventDefault();
                    const $currentSubmit = $('[data-html-form-id="' + formHtmlId + '"]');
                    $form.find('input[name="simple_recaptcha_token"]').val(response);
                    $currentSubmit.removeAttr("data-disabled");
                    // Click goes for regular forms, mousedown for AJAX forms.
                    $currentSubmit.click();
                    $currentSubmit.mousedown();
                  }
                  else {
                    // Mark captcha widget with error-like border.
                    $captcha.children().css({
                      "border": "1px solid #e74c3c",
                      "border-radius": "4px"
                    });
                    $captcha.addClass('recaptcha-error');
                    e.preventDefault();
                  }
                }
              }
            });
          });
        }
      }
    }
  };
})(jQuery);
;
/**
 * @file
 *  News Letter Subscription PopUp Block.
 */

(function ($, Drupal, Leica) {
  'use strict';

  if (typeof Drupal.AjaxCommands !== 'undefined') {
    Drupal.AjaxCommands.prototype.resetRecaptcha = function (ajax, response, status) {
      if (typeof grecaptcha !== 'undefined') {
        grecaptcha.reset();
      }
    };
  }

  /**
   * Attached behavior for News Letter Subscription PopUp Block.
   *
   * @type {{attach: Drupal.behaviors.NewsLetterSubscriptionPopUpBlock.attach}}
   */
  Drupal.behaviors.NewsLetterSubscriptionPopUpBlock = {
    attach: function attach(context) {
      Drupal.resetNewsLetterSubscriptionPopUpBlock = function(form) {
        $(form).find('.form-type-email').removeClass('isnot-valid-email').removeClass('is-valid-email');
        $(form).find('.form-type-email .status-message').text('').attr('role', '').removeClass('error');
        $(form).find('.form-item-country').removeClass('isnot-valid-country').removeClass('is-valid-country');
        $(form).find('.form-item-country .status-message').text('').attr('role', '').removeClass('error');
        $(form).find('input[name=ludwig]').val('');
        form.reset();
        return false;
      };

      // Target block selector.
      var $heroImageContainer = $('#block-newslettersubscriptionpopupblock');

      // Check current url for #newsletter.
      var $urlCheck = function () {
        // Check if url contains #newsletter
        var urlStringCheck = window.location.hash;

        // Check if url contains #newsletter.
        if ('#newsletter' === urlStringCheck && $heroImageContainer.length) {
          $heroImageContainer.show();
        }
      };

      if( $('.email-newsletter-subscription').hasClass( "popup" ) && $heroImageContainer.length) {
        $heroImageContainer.show();
      }
      else if ($heroImageContainer.length) {
        // Hide the block if in the url there is no #newsletter.
        $heroImageContainer.hide();
      }

      // Call it on first load.
      $urlCheck();

      // On url change.
      window.addEventListener('hashchange', function() {
        $urlCheck();
      });

      // Hide the Newsletter subscription popup if cancel is clicked.
      let closeNewsletterButton = once('add-click-handler', '#close-newsletter-subscription-popup', context);
      closeNewsletterButton.forEach(initCloseButtonClick);
      function initCloseButtonClick(el) {
        $(el).on('click', function (event) {
          // Stop default execution of click event.
          event.preventDefault();
          event.stopPropagation();

          if($heroImageContainer.length) {
            $heroImageContainer.hide();
          }

          $('.email-newsletter-subscription').removeClass("popup");
          $('body').removeClass('body-overflow');

          Leica.removeLocationHash();
        });
      }

      let newsLetterSubscriptionInput = once('newsletter-subscription-input', '.email-newsletter-subscription-popup', context);
      newsLetterSubscriptionInput.forEach(initNewsletterPopupInput);
      function initNewsletterPopupInput(el) {
        $(el).blur(function(){
          let email = $(this).val();
          let formItem = $(this).parent();

          if (formItem.find('.status-message').length < 1) {
            formItem.append('<span class="status-message"/>');
          }
          var status = $('.form-type-email .status-message');

          if (email.length > 0) {
            if(!emailValidator(email)) {
              formItem.addClass('isnot-valid-email');
              formItem.removeClass('is-valid-email');
              status.text(Drupal.t('Email address is not valid.')).attr('role', 'alert').addClass('error');
            } else {
              formItem.removeClass('isnot-valid-email');
              formItem.addClass('is-valid-email');
              status.text('').attr('role', '').removeClass('error');
            }
          }

          if (!email) {
            status.remove();
            formItem.removeClass('isnot-valid-email');
            formItem.removeClass('is-valid-email');
          }
        });
      }

      let newsLetterSubscriptionCountries = once('countries-list-change', '.country-newsletter-subscription-popup', context);
      newsLetterSubscriptionCountries.forEach(initNewsletterPopupCountries);
      function initNewsletterPopupCountries(el) {

        $(el).on('change', function (){
          const country = $(this).val();
          const wrapper = $(this).parent();

          if (wrapper.find('.status-message').length < 1) {
            wrapper.append('<span class="status-message"/>');
          }
          const status = $('.form-item-country .status-message');

          if (country == 'none') {

            $('.form-item-country').addClass('isnot-valid-country');
            $('.form-item-country').removeClass('is-valid-country');
            status.text(Drupal.t('Please select country.')).attr('role', 'alert').addClass('error');

          } else {
            $('.form-item-country').removeClass('isnot-valid-country');
            $('.form-item-country').addClass('is-valid-country');
            status.text('').attr('role', '').removeClass('error');
          }

        });
      }

      $('.confirmation-dialog .ui-dialog-titlebar-close').once().on('click', function() {
        $('.block-news-letter-subscription-pop-up').hide();
        $('body').removeClass('body-overflow');

        Leica.removeLocationHash();
      });
      // simple_recaptcha trigger rendering.
      if ($('form.newsletter-subscription-popup-form').find('.recaptcha-wrapper').hasClass('recaptcha-visible') === false) {
        setTimeout(() => {
          $('form.newsletter-subscription-popup-form .simple-recaptcha-submit').trigger('click');
        }, 1000);
      };
    },
  };

  /**
   * Listens drupalAjaxFormValidate event and check form by browser to prevent sending of invalid forms to BE.
   *
   * @type {{attach(*=): void}}
   */
  Drupal.behaviors.ajaxFormValidation = {
    attach: function attach(context) {
      $(context).on("drupalAjaxFormValidate", function(event) {
        if ($(event.target).is('input[type="submit"]')) {
          let form = $(event.target).closest("form");
          let valid = $(form)[0].checkValidity();
          if (!valid && $(form).is(':visible')) {
            $(form)[0].reportValidity();
          }

          return valid;
        }
      });
    }
  };
})(jQuery, Drupal, window.Leica);
;
/*!
 * jQuery Form Plugin
 * version: 4.3.0
 * Requires jQuery v1.7.2 or later
 * Project repository: https://github.com/jquery-form/form

 * Copyright 2017 Kevin Morris
 * Copyright 2006 M. Alsup

 * Dual licensed under the LGPL-2.1+ or MIT licenses
 * https://github.com/jquery-form/form#license

 * This library is free software; you can redistribute it and/or
 * modify it under the terms of the GNU Lesser General Public
 * License as published by the Free Software Foundation; either
 * version 2.1 of the License, or (at your option) any later version.
 * This library is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the GNU
 * Lesser General Public License for more details.
 */
!function(r){"function"==typeof define&&define.amd?define(["jquery"],r):"object"==typeof module&&module.exports?module.exports=function(e,t){return void 0===t&&(t="undefined"!=typeof window?require("jquery"):require("jquery")(e)),r(t),t}:r(jQuery)}(function(q){"use strict";var m=/\r?\n/g,S={};S.fileapi=void 0!==q('<input type="file">').get(0).files,S.formdata=void 0!==window.FormData;var _=!!q.fn.prop;function o(e){var t=e.data;e.isDefaultPrevented()||(e.preventDefault(),q(e.target).closest("form").ajaxSubmit(t))}function i(e){var t=e.target,r=q(t);if(!r.is("[type=submit],[type=image]")){var a=r.closest("[type=submit]");if(0===a.length)return;t=a[0]}var n,o=t.form;"image"===(o.clk=t).type&&(void 0!==e.offsetX?(o.clk_x=e.offsetX,o.clk_y=e.offsetY):"function"==typeof q.fn.offset?(n=r.offset(),o.clk_x=e.pageX-n.left,o.clk_y=e.pageY-n.top):(o.clk_x=e.pageX-t.offsetLeft,o.clk_y=e.pageY-t.offsetTop)),setTimeout(function(){o.clk=o.clk_x=o.clk_y=null},100)}function N(){var e;q.fn.ajaxSubmit.debug&&(e="[jquery.form] "+Array.prototype.join.call(arguments,""),window.console&&window.console.log?window.console.log(e):window.opera&&window.opera.postError&&window.opera.postError(e))}q.fn.attr2=function(){if(!_)return this.attr.apply(this,arguments);var e=this.prop.apply(this,arguments);return e&&e.jquery||"string"==typeof e?e:this.attr.apply(this,arguments)},q.fn.ajaxSubmit=function(M,e,t,r){if(!this.length)return N("ajaxSubmit: skipping submit process - no element selected"),this;var O,a,n,o,X=this;"function"==typeof M?M={success:M}:"string"==typeof M||!1===M&&0<arguments.length?(M={url:M,data:e,dataType:t},"function"==typeof r&&(M.success=r)):void 0===M&&(M={}),O=M.method||M.type||this.attr2("method"),n=(n=(n="string"==typeof(a=M.url||this.attr2("action"))?q.trim(a):"")||window.location.href||"")&&(n.match(/^([^#]+)/)||[])[1],o=/(MSIE|Trident)/.test(navigator.userAgent||"")&&/^https/i.test(window.location.href||"")?"javascript:false":"about:blank",M=q.extend(!0,{url:n,success:q.ajaxSettings.success,type:O||q.ajaxSettings.type,iframeSrc:o},M);var i={};if(this.trigger("form-pre-serialize",[this,M,i]),i.veto)return N("ajaxSubmit: submit vetoed via form-pre-serialize trigger"),this;if(M.beforeSerialize&&!1===M.beforeSerialize(this,M))return N("ajaxSubmit: submit aborted via beforeSerialize callback"),this;var s=M.traditional;void 0===s&&(s=q.ajaxSettings.traditional);var u,c,C=[],l=this.formToArray(M.semantic,C,M.filtering);if(M.data&&(c=q.isFunction(M.data)?M.data(l):M.data,M.extraData=c,u=q.param(c,s)),M.beforeSubmit&&!1===M.beforeSubmit(l,this,M))return N("ajaxSubmit: submit aborted via beforeSubmit callback"),this;if(this.trigger("form-submit-validate",[l,this,M,i]),i.veto)return N("ajaxSubmit: submit vetoed via form-submit-validate trigger"),this;var f=q.param(l,s);u&&(f=f?f+"&"+u:u),"GET"===M.type.toUpperCase()?(M.url+=(0<=M.url.indexOf("?")?"&":"?")+f,M.data=null):M.data=f;var d,m,p,h=[];M.resetForm&&h.push(function(){X.resetForm()}),M.clearForm&&h.push(function(){X.clearForm(M.includeHidden)}),!M.dataType&&M.target?(d=M.success||function(){},h.push(function(e,t,r){var a=arguments,n=M.replaceTarget?"replaceWith":"html";q(M.target)[n](e).each(function(){d.apply(this,a)})})):M.success&&(q.isArray(M.success)?q.merge(h,M.success):h.push(M.success)),M.success=function(e,t,r){for(var a=M.context||this,n=0,o=h.length;n<o;n++)h[n].apply(a,[e,t,r||X,X])},M.error&&(m=M.error,M.error=function(e,t,r){var a=M.context||this;m.apply(a,[e,t,r,X])}),M.complete&&(p=M.complete,M.complete=function(e,t){var r=M.context||this;p.apply(r,[e,t,X])});var v=0<q("input[type=file]:enabled",this).filter(function(){return""!==q(this).val()}).length,g="multipart/form-data",x=X.attr("enctype")===g||X.attr("encoding")===g,y=S.fileapi&&S.formdata;N("fileAPI :"+y);var b,T=(v||x)&&!y;!1!==M.iframe&&(M.iframe||T)?M.closeKeepAlive?q.get(M.closeKeepAlive,function(){b=w(l)}):b=w(l):b=(v||x)&&y?function(e){for(var r=new FormData,t=0;t<e.length;t++)r.append(e[t].name,e[t].value);if(M.extraData){var a=function(e){var t,r,a=q.param(e,M.traditional).split("&"),n=a.length,o=[];for(t=0;t<n;t++)a[t]=a[t].replace(/\+/g," "),r=a[t].split("="),o.push([decodeURIComponent(r[0]),decodeURIComponent(r[1])]);return o}(M.extraData);for(t=0;t<a.length;t++)a[t]&&r.append(a[t][0],a[t][1])}M.data=null;var n=q.extend(!0,{},q.ajaxSettings,M,{contentType:!1,processData:!1,cache:!1,type:O||"POST"});M.uploadProgress&&(n.xhr=function(){var e=q.ajaxSettings.xhr();return e.upload&&e.upload.addEventListener("progress",function(e){var t=0,r=e.loaded||e.position,a=e.total;e.lengthComputable&&(t=Math.ceil(r/a*100)),M.uploadProgress(e,r,a,t)},!1),e});n.data=null;var o=n.beforeSend;return n.beforeSend=function(e,t){M.formData?t.data=M.formData:t.data=r,o&&o.call(this,e,t)},q.ajax(n)}(l):q.ajax(M),X.removeData("jqxhr").data("jqxhr",b);for(var j=0;j<C.length;j++)C[j]=null;return this.trigger("form-submit-notify",[this,M]),this;function w(e){var t,r,l,f,o,d,m,p,a,n,h,v,i=X[0],g=q.Deferred();if(g.abort=function(e){p.abort(e)},e)for(r=0;r<C.length;r++)t=q(C[r]),_?t.prop("disabled",!1):t.removeAttr("disabled");(l=q.extend(!0,{},q.ajaxSettings,M)).context=l.context||l,o="jqFormIO"+(new Date).getTime();var s=i.ownerDocument,u=X.closest("body");if(l.iframeTarget?(n=(d=q(l.iframeTarget,s)).attr2("name"))?o=n:d.attr2("name",o):(d=q('<iframe name="'+o+'" src="'+l.iframeSrc+'" />',s)).css({position:"absolute",top:"-1000px",left:"-1000px"}),m=d[0],p={aborted:0,responseText:null,responseXML:null,status:0,statusText:"n/a",getAllResponseHeaders:function(){},getResponseHeader:function(){},setRequestHeader:function(){},abort:function(e){var t="timeout"===e?"timeout":"aborted";N("aborting upload... "+t),this.aborted=1;try{m.contentWindow.document.execCommand&&m.contentWindow.document.execCommand("Stop")}catch(e){}d.attr("src",l.iframeSrc),p.error=t,l.error&&l.error.call(l.context,p,t,e),f&&q.event.trigger("ajaxError",[p,l,t]),l.complete&&l.complete.call(l.context,p,t)}},(f=l.global)&&0==q.active++&&q.event.trigger("ajaxStart"),f&&q.event.trigger("ajaxSend",[p,l]),l.beforeSend&&!1===l.beforeSend.call(l.context,p,l))return l.global&&q.active--,g.reject(),g;if(p.aborted)return g.reject(),g;(a=i.clk)&&(n=a.name)&&!a.disabled&&(l.extraData=l.extraData||{},l.extraData[n]=a.value,"image"===a.type&&(l.extraData[n+".x"]=i.clk_x,l.extraData[n+".y"]=i.clk_y));var x=1,y=2;function b(t){var r=null;try{t.contentWindow&&(r=t.contentWindow.document)}catch(e){N("cannot get iframe.contentWindow document: "+e)}if(r)return r;try{r=t.contentDocument?t.contentDocument:t.document}catch(e){N("cannot get iframe.contentDocument: "+e),r=t.document}return r}var c=q("meta[name=csrf-token]").attr("content"),T=q("meta[name=csrf-param]").attr("content");function j(){var e=X.attr2("target"),t=X.attr2("action"),r=X.attr("enctype")||X.attr("encoding")||"multipart/form-data";i.setAttribute("target",o),O&&!/post/i.test(O)||i.setAttribute("method","POST"),t!==l.url&&i.setAttribute("action",l.url),l.skipEncodingOverride||O&&!/post/i.test(O)||X.attr({encoding:"multipart/form-data",enctype:"multipart/form-data"}),l.timeout&&(v=setTimeout(function(){h=!0,A(x)},l.timeout));var a=[];try{if(l.extraData)for(var n in l.extraData)l.extraData.hasOwnProperty(n)&&(q.isPlainObject(l.extraData[n])&&l.extraData[n].hasOwnProperty("name")&&l.extraData[n].hasOwnProperty("value")?a.push(q('<input type="hidden" name="'+l.extraData[n].name+'">',s).val(l.extraData[n].value).appendTo(i)[0]):a.push(q('<input type="hidden" name="'+n+'">',s).val(l.extraData[n]).appendTo(i)[0]));l.iframeTarget||d.appendTo(u),m.attachEvent?m.attachEvent("onload",A):m.addEventListener("load",A,!1),setTimeout(function e(){try{var t=b(m).readyState;N("state = "+t),t&&"uninitialized"===t.toLowerCase()&&setTimeout(e,50)}catch(e){N("Server abort: ",e," (",e.name,")"),A(y),v&&clearTimeout(v),v=void 0}},15);try{i.submit()}catch(e){document.createElement("form").submit.apply(i)}}finally{i.setAttribute("action",t),i.setAttribute("enctype",r),e?i.setAttribute("target",e):X.removeAttr("target"),q(a).remove()}}T&&c&&(l.extraData=l.extraData||{},l.extraData[T]=c),l.forceSync?j():setTimeout(j,10);var w,S,k,D=50;function A(e){if(!p.aborted&&!k){if((S=b(m))||(N("cannot access response document"),e=y),e===x&&p)return p.abort("timeout"),void g.reject(p,"timeout");if(e===y&&p)return p.abort("server abort"),void g.reject(p,"error","server abort");if(S&&S.location.href!==l.iframeSrc||h){m.detachEvent?m.detachEvent("onload",A):m.removeEventListener("load",A,!1);var t,r="success";try{if(h)throw"timeout";var a="xml"===l.dataType||S.XMLDocument||q.isXMLDoc(S);if(N("isXml="+a),!a&&window.opera&&(null===S.body||!S.body.innerHTML)&&--D)return N("requeing onLoad callback, DOM not available"),void setTimeout(A,250);var n=S.body?S.body:S.documentElement;p.responseText=n?n.innerHTML:null,p.responseXML=S.XMLDocument?S.XMLDocument:S,a&&(l.dataType="xml"),p.getResponseHeader=function(e){return{"content-type":l.dataType}[e.toLowerCase()]},n&&(p.status=Number(n.getAttribute("status"))||p.status,p.statusText=n.getAttribute("statusText")||p.statusText);var o,i,s,u=(l.dataType||"").toLowerCase(),c=/(json|script|text)/.test(u);c||l.textarea?(o=S.getElementsByTagName("textarea")[0])?(p.responseText=o.value,p.status=Number(o.getAttribute("status"))||p.status,p.statusText=o.getAttribute("statusText")||p.statusText):c&&(i=S.getElementsByTagName("pre")[0],s=S.getElementsByTagName("body")[0],i?p.responseText=i.textContent?i.textContent:i.innerText:s&&(p.responseText=s.textContent?s.textContent:s.innerText)):"xml"===u&&!p.responseXML&&p.responseText&&(p.responseXML=F(p.responseText));try{w=E(p,u,l)}catch(e){r="parsererror",p.error=t=e||r}}catch(e){N("error caught: ",e),r="error",p.error=t=e||r}p.aborted&&(N("upload aborted"),r=null),p.status&&(r=200<=p.status&&p.status<300||304===p.status?"success":"error"),"success"===r?(l.success&&l.success.call(l.context,w,"success",p),g.resolve(p.responseText,"success",p),f&&q.event.trigger("ajaxSuccess",[p,l])):r&&(void 0===t&&(t=p.statusText),l.error&&l.error.call(l.context,p,r,t),g.reject(p,"error",t),f&&q.event.trigger("ajaxError",[p,l,t])),f&&q.event.trigger("ajaxComplete",[p,l]),f&&!--q.active&&q.event.trigger("ajaxStop"),l.complete&&l.complete.call(l.context,p,r),k=!0,l.timeout&&clearTimeout(v),setTimeout(function(){l.iframeTarget?d.attr("src",l.iframeSrc):d.remove(),p.responseXML=null},100)}}}var F=q.parseXML||function(e,t){return window.ActiveXObject?((t=new ActiveXObject("Microsoft.XMLDOM")).async="false",t.loadXML(e)):t=(new DOMParser).parseFromString(e,"text/xml"),t&&t.documentElement&&"parsererror"!==t.documentElement.nodeName?t:null},L=q.parseJSON||function(e){return window.eval("("+e+")")},E=function(e,t,r){var a=e.getResponseHeader("content-type")||"",n=("xml"===t||!t)&&0<=a.indexOf("xml"),o=n?e.responseXML:e.responseText;return n&&"parsererror"===o.documentElement.nodeName&&q.error&&q.error("parsererror"),r&&r.dataFilter&&(o=r.dataFilter(o,t)),"string"==typeof o&&(("json"===t||!t)&&0<=a.indexOf("json")?o=L(o):("script"===t||!t)&&0<=a.indexOf("javascript")&&q.globalEval(o)),o};return g}},q.fn.ajaxForm=function(e,t,r,a){if(("string"==typeof e||!1===e&&0<arguments.length)&&(e={url:e,data:t,dataType:r},"function"==typeof a&&(e.success=a)),(e=e||{}).delegation=e.delegation&&q.isFunction(q.fn.on),e.delegation||0!==this.length)return e.delegation?(q(document).off("submit.form-plugin",this.selector,o).off("click.form-plugin",this.selector,i).on("submit.form-plugin",this.selector,e,o).on("click.form-plugin",this.selector,e,i),this):(e.beforeFormUnbind&&e.beforeFormUnbind(this,e),this.ajaxFormUnbind().on("submit.form-plugin",e,o).on("click.form-plugin",e,i));var n={s:this.selector,c:this.context};return!q.isReady&&n.s?(N("DOM not ready, queuing ajaxForm"),q(function(){q(n.s,n.c).ajaxForm(e)})):N("terminating; zero elements found by selector"+(q.isReady?"":" (DOM not ready)")),this},q.fn.ajaxFormUnbind=function(){return this.off("submit.form-plugin click.form-plugin")},q.fn.formToArray=function(e,t,r){var a=[];if(0===this.length)return a;var n,o,i,s,u,c,l,f,d,m,p=this[0],h=this.attr("id"),v=(v=e||void 0===p.elements?p.getElementsByTagName("*"):p.elements)&&q.makeArray(v);if(h&&(e||/(Edge|Trident)\//.test(navigator.userAgent))&&(n=q(':input[form="'+h+'"]').get()).length&&(v=(v||[]).concat(n)),!v||!v.length)return a;for(q.isFunction(r)&&(v=q.map(v,r)),o=0,c=v.length;o<c;o++)if((m=(u=v[o]).name)&&!u.disabled)if(e&&p.clk&&"image"===u.type)p.clk===u&&(a.push({name:m,value:q(u).val(),type:u.type}),a.push({name:m+".x",value:p.clk_x},{name:m+".y",value:p.clk_y}));else if((s=q.fieldValue(u,!0))&&s.constructor===Array)for(t&&t.push(u),i=0,l=s.length;i<l;i++)a.push({name:m,value:s[i]});else if(S.fileapi&&"file"===u.type){t&&t.push(u);var g=u.files;if(g.length)for(i=0;i<g.length;i++)a.push({name:m,value:g[i],type:u.type});else a.push({name:m,value:"",type:u.type})}else null!=s&&(t&&t.push(u),a.push({name:m,value:s,type:u.type,required:u.required}));return e||!p.clk||(m=(d=(f=q(p.clk))[0]).name)&&!d.disabled&&"image"===d.type&&(a.push({name:m,value:f.val()}),a.push({name:m+".x",value:p.clk_x},{name:m+".y",value:p.clk_y})),a},q.fn.formSerialize=function(e){return q.param(this.formToArray(e))},q.fn.fieldSerialize=function(n){var o=[];return this.each(function(){var e=this.name;if(e){var t=q.fieldValue(this,n);if(t&&t.constructor===Array)for(var r=0,a=t.length;r<a;r++)o.push({name:e,value:t[r]});else null!=t&&o.push({name:this.name,value:t})}}),q.param(o)},q.fn.fieldValue=function(e){for(var t=[],r=0,a=this.length;r<a;r++){var n=this[r],o=q.fieldValue(n,e);null==o||o.constructor===Array&&!o.length||(o.constructor===Array?q.merge(t,o):t.push(o))}return t},q.fieldValue=function(e,t){var r=e.name,a=e.type,n=e.tagName.toLowerCase();if(void 0===t&&(t=!0),t&&(!r||e.disabled||"reset"===a||"button"===a||("checkbox"===a||"radio"===a)&&!e.checked||("submit"===a||"image"===a)&&e.form&&e.form.clk!==e||"select"===n&&-1===e.selectedIndex))return null;if("select"!==n)return q(e).val().replace(m,"\r\n");var o=e.selectedIndex;if(o<0)return null;for(var i=[],s=e.options,u="select-one"===a,c=u?o+1:s.length,l=u?o:0;l<c;l++){var f=s[l];if(f.selected&&!f.disabled){var d=(d=f.value)||(f.attributes&&f.attributes.value&&!f.attributes.value.specified?f.text:f.value);if(u)return d;i.push(d)}}return i},q.fn.clearForm=function(e){return this.each(function(){q("input,select,textarea",this).clearFields(e)})},q.fn.clearFields=q.fn.clearInputs=function(r){var a=/^(?:color|date|datetime|email|month|number|password|range|search|tel|text|time|url|week)$/i;return this.each(function(){var e=this.type,t=this.tagName.toLowerCase();a.test(e)||"textarea"===t?this.value="":"checkbox"===e||"radio"===e?this.checked=!1:"select"===t?this.selectedIndex=-1:"file"===e?/MSIE/.test(navigator.userAgent)?q(this).replaceWith(q(this).clone(!0)):q(this).val(""):r&&(!0===r&&/hidden/.test(e)||"string"==typeof r&&q(this).is(r))&&(this.value="")})},q.fn.resetForm=function(){return this.each(function(){var t=q(this),e=this.tagName.toLowerCase();switch(e){case"input":this.checked=this.defaultChecked;case"textarea":return this.value=this.defaultValue,!0;case"option":case"optgroup":var r=t.parents("select");return r.length&&r[0].multiple?"option"===e?this.selected=this.defaultSelected:t.find("option").resetForm():r.resetForm(),!0;case"select":return t.find("option").each(function(e){if(this.selected=this.defaultSelected,this.defaultSelected&&!t[0].multiple)return t[0].selectedIndex=e,!1}),!0;case"label":var a=q(t.attr("for")),n=t.find("input,select,textarea");return a[0]&&n.unshift(a[0]),n.resetForm(),!0;case"form":return"function"!=typeof this.reset&&("object"!=typeof this.reset||this.reset.nodeType)||this.reset(),!0;default:return t.find("form,input,label,select,textarea").resetForm(),!0}})},q.fn.enable=function(e){return void 0===e&&(e=!0),this.each(function(){this.disabled=!e})},q.fn.selected=function(r){return void 0===r&&(r=!0),this.each(function(){var e,t=this.type;"checkbox"===t||"radio"===t?this.checked=r:"option"===this.tagName.toLowerCase()&&(e=q(this).parent("select"),r&&e[0]&&"select-one"===e[0].type&&e.find("option").selected(!1),this.selected=r)})},q.fn.ajaxSubmit.debug=!1});

;
/**
 * @file
 * News Letter Subscription.
 */

(function ($, Drupal) {
  'use strict';

  /**
   * Attached behavior for News Letter Subscription.
   *
   * @type {{attach: Drupal.behaviors.NewsLetterSubscription.attach}}
   */
  Drupal.behaviors.NewsLetterSubscription = {
    attach: function attach(context) {

      let newsletterParagraph = once('newsletter-paragraph', '.paragraph--type--newsletter-paragraph', context);
      newsletterParagraph.forEach(initNewsletterParagraph);
      function initNewsletterParagraph(el) {
        $(el).find('.open-subscription-form').on('click', function(event) {

          // Stop default execution of click event.
          event.preventDefault();
          event.stopPropagation();

          var newsletter = $(el).find('.newsletter-subscription-form');
          var email = newsletter.find('.email-newsletter-subscription').val();

          if ($('.status-message').length < 1) {
            newsletter.find('.form-type-email').append('<span class="status-message"/>');
          }

          var status = $('.status-message');

          if (email.length > 0) {
            if(!emailValidator(email)) {
              newsletter.find('.form-type-email').addClass('isnot-valid-email');
              newsletter.find('.form-type-email').removeClass('is-valid-email');
              status.text(Drupal.t('Email address is not valid.')).attr('role', 'alert').addClass('error');
            } else {
              newsletter.find('.form-type-email').removeClass('isnot-valid-email');
              newsletter.find('.form-type-email').addClass('is-valid-email');
              status.text('').attr('role', '').removeClass('error');
              newsletter.find('.email-newsletter-subscription').addClass("popup");

              var $popupBlock = $('.block-leica-newsletter.block-news-letter-subscription-pop-up:first');
              $popupBlock.find('.email-newsletter-subscription-popup')
                .val(email);

              $('body').addClass('body-overflow');
              $popupBlock.show();
            }
          }
          if (!email) {
            status.remove();
            newsletter.find('.form-type-email').removeClass('isnot-valid-email');
            newsletter.find('.form-type-email').removeClass('is-valid-email');
          }

          var innerWrapper = $(el).find('.inner-wrapper');
          if (innerWrapper.find('.field--name-field-ludwig-flag-placehold').length) {
            var ludwigFlag = innerWrapper.find('.field--name-field-ludwig-flag-placehold').html();
            $('.ludwig-newsletter-subscription-popup').val(ludwigFlag);
          }

        });

        $(el).find('.email-newsletter-subscription').blur(function(){
          let email = $(el).val();
          if (!email) {
            $(el).parents('.newsletter-subscription-form').find('.form-type-email').removeClass('isnot-valid-email');
            $(el).parents('.newsletter-subscription-form').find('.form-type-email').removeClass('is-valid-email');
          }
        });
      }
    },
  };

})(jQuery, Drupal);
;
function emailValidator(email) {
  var regex = /^(([^<>()\[\]\\.,;:\s@"]+(\.[^<>()\[\]\\.,;:\s@"]+)*)|(".+"))@((\[[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}])|(([a-zA-Z\-0-9]+\.)+[a-zA-Z]{2,}))$/;
  return regex.test(email);
};
;
/*
 * jQuery throttle / debounce - v1.1 - 3/7/2010
 * http://benalman.com/projects/jquery-throttle-debounce-plugin/
 * 
 * Copyright (c) 2010 "Cowboy" Ben Alman
 * Dual licensed under the MIT and GPL licenses.
 * http://benalman.com/about/license/
 */
(function(b,c){var $=b.jQuery||b.Cowboy||(b.Cowboy={}),a;$.throttle=a=function(e,f,j,i){var h,d=0;if(typeof f!=="boolean"){i=j;j=f;f=c}function g(){var o=this,m=+new Date()-d,n=arguments;function l(){d=+new Date();j.apply(o,n)}function k(){h=c}if(i&&!h){l()}h&&clearTimeout(h);if(i===c&&m>e){l()}else{if(f!==true){h=setTimeout(i?k:l,i===c?e-m:e)}}}if($.guid){g.guid=j.guid=j.guid||$.guid++}return g};$.debounce=function(d,e,f){return f===c?a(d,e,false):a(d,f,e!==false)}})(this);;
/**
 * @file
 * Responsive tables script.
 */

(function ($, Drupal, once) {
  Drupal.behaviors.leicaMobileTableEffect = {
    attach: function attach(context) {
      const responsiveTables = once('responsive-tables', '.field--type-text-long table.responsive-table', context);

      if (responsiveTables.lenght === 0) {
        return false;
      }

      function initResponsive(el) {
        const table = $(el);
        table.wrap('<div class="responsive-table mobile-table-effect"><div class="table-wrapper"></div></div>');

        const tableWidth = table.outerWidth();
        const parent = table.closest('.field--type-text-long');
        const parentWidth = parent.outerWidth();

        // Restart the white space prop if width is set from editor.
        if (window.matchMedia('(min-width: 768px)').matches) {
          const tableStyle = table.attr('style');

          if (tableStyle !== undefined &&
            (tableStyle.indexOf('width') !== -1 && tableStyle.indexOf('px') !== -1)) {
            parent.find('.responsive-table').addClass('table-default--respect-width');
          }
        }

        if (parentWidth < tableWidth) {
          table.closest('.mobile-table-effect').addClass('mobile-table-effect--shown');
        }
      }

      responsiveTables.forEach(initResponsive);

      // Remove the blur effect at the end of the scroll.
      const checkScrollEndOfTable = function () {
        const $element = $(this);
        const parent = $element.parent();

        if (parent.hasClass('mobile-table-effect')) {
          const width = $element.outerWidth();
          const { scrollWidth } = $element.get(0);
          const scrollLeft = $element.scrollLeft();

          if ((scrollWidth - scrollLeft) === width) {
            parent.removeClass('mobile-table-effect--shown');
          }
          else {
            parent.addClass('mobile-table-effect--shown');
          }
        }
      };

      $('.table-wrapper').scroll($.throttle(200, checkScrollEndOfTable));

      // // Product firmware information collapsible tables table
      const technicalTables = $('.field--type-text-long table.technical-details');

      if (technicalTables.length > 0) {
        technicalTables.closest('.field--type-text-long').addClass('full-width');
      }

      // Product firmware information collapsible tables table
      const technicalTablesCollapsible = $('.field--type-text-long table.technical-details-collapsed');

      if (technicalTablesCollapsible.length > 0) {
        technicalTablesCollapsible.closest('.field--type-text-long').addClass('collapsible-tables full-width');
      }

      const colasibleTables = once('colapsible-tables', '.collapsible-tables', context);

      function initColapsible(el) {
        const fieldContainer = $(el);
        const rows = fieldContainer.find('table.technical-details-collapsed tr');
        const maxNumberVisibleRows = 6;

        if (rows.length > maxNumberVisibleRows) {
          let sumHeight = 0; // first six rows height
          let prevIndex = 0;
          let differentTablesNumber = 0;
          const tableMarginBottom = fieldContainer.find('table').outerHeight(true) - fieldContainer.find('table').outerHeight();

          for (let i = 0; i < maxNumberVisibleRows; i += 1) {
            const row = $(rows[i]);
            const currentIndex = row.closest('table').index();

            // check if there are more than one table holding the first 6 rows
            if (prevIndex !== currentIndex) {
              differentTablesNumber += 1;
              prevIndex = currentIndex;
            }

            sumHeight += row.outerHeight();
          }

          if (differentTablesNumber > 0) {
            differentTablesNumber -= 1; // remove last table margin
          }

          const maxHeight = sumHeight + differentTablesNumber * tableMarginBottom;

          fieldContainer.find('table.technical-details-collapsed').wrapAll(`<div class="technical-tables-collapsible" style="max-height:${maxHeight}px" />`);

          const tablesContainer = fieldContainer.find('.technical-tables-collapsible');

          tablesContainer.wrap('<div class="collapsible-wrapper"/>').addClass('collapsed').removeClass('expanded');
          fieldContainer.find('.collapsible-wrapper').append(`<div><a href="javascript:;" class="button--secondary toggle expand">${Drupal.t('Show more')}</a></div>`);
        }
      }

      colasibleTables.forEach(initColapsible);

      const toggleTableButton = once('toggle-table-button', '.toggle', context);

      function clickToggleButton(el) {
        $(el).click(function () {
          const button = $(this);

          if (button.hasClass('expand')) {
            button.removeClass('expand').addClass('collapse').text(Drupal.t('Show less'));
            button.closest('.collapsible-wrapper').find('.technical-tables-collapsible').removeClass('collapsed').addClass('expanded');
          }
          else if (button.hasClass('collapse')) {
            button.addClass('expand').removeClass('collapse').text(Drupal.t('Show more'));
            button.closest('.collapsible-wrapper').find('.technical-tables-collapsible').addClass('collapsed').removeClass('expanded');
          }
        });
      }

      toggleTableButton.forEach(clickToggleButton);
    },
  };
}(jQuery, Drupal, once));
;
/*
* Testimonial parallax
*/
(function (Drupal) {
  Drupal.behaviors.testimonialParallax = {
    attach(context) {
      gsap.registerPlugin(ScrollTrigger);

      const testimonialParallaxTriggers = document.querySelectorAll('.paragraph--type--parallax-testimonial', context);

      function addTestimonialTimeline(testimonialParagraph) {
        const testimonialContainer = testimonialParagraph.querySelector('.parallax--content-wrapper');
        const imageContainer = testimonialParagraph.querySelector('.parallax--image .media--image');

        gsap.defaults({ ease: 'none', duration: 1 });

        gsap.timeline({
          scrollTrigger: {
            trigger: testimonialParagraph,
            start: 'top+=10% 80%',
            end: 'bottom 40%',
            scrub: 0.5,
            fastScrollEnd: true,
            preventOverlaps: true,
            toggleActions: 'restart none none reverse',
          },
        })
          .from(testimonialContainer, {
            y: testimonialParagraph.offsetHeight / 3,
            duration: 2.5,
            ease: 'power2.out',
          })
          .to(imageContainer, {
            opacity: 0.95,
            yoyo: true,
            repeat: 1,
            ease: 'circ.inOut',
            duration: 2.5,
          }, '<1.75')
          .to(testimonialContainer, {
            opacity: 0,
            duration: 3.5,
          }, '<.25');
      }

      testimonialParallaxTriggers.forEach(addTestimonialTimeline);
    },
  };
}(Drupal));
;
/**
 * Copyright 2016 Google Inc. All Rights Reserved.
 *
 * Licensed under the W3C SOFTWARE AND DOCUMENT NOTICE AND LICENSE.
 *
 *  https://www.w3.org/Consortium/Legal/2015/copyright-software-and-document
 *
 * @todo Most of this file could be loaded conditionally, but there is no
 *   standard way in Drupal and no way to do it synchronously, so that dependent
 *   scripts don't have to use tricks in order to wait while polyfill loads.
 */
(function () {
  // Exit early if we're not running in a browser.
  if (typeof window !== 'object') {
    return;
  }

  // Exit early if all IntersectionObserver and IntersectionObserverEntry
  // features are natively supported.
  if ('IntersectionObserver' in window &&
    'IntersectionObserverEntry' in window &&
    'intersectionRatio' in window.IntersectionObserverEntry.prototype) {
  // Minimal polyfill for Edge 15's lack of `isIntersecting`
    // See: https://github.com/w3c/IntersectionObserver/issues/211
    if (!('isIntersecting' in window.IntersectionObserverEntry.prototype)) {
      Object.defineProperty(
        window.IntersectionObserverEntry.prototype,
        'isIntersecting',
        {
          get() {
            return this.intersectionRatio > 0;
          },
        },
      );
    }
    return;
  }

  /**
 * Returns the embedding frame element, if any.
 * @param {!Document} doc
 * @return {!Element}
 */
  function getFrameElement(doc) {
    try {
      return doc.defaultView && doc.defaultView.frameElement || null;
    }
    catch (e) {
    // Ignore the error.
      return null;
    }
  }

  /**
 * A local reference to the root document.
 */
  const document = (function (startDoc) {
    let doc = startDoc;
    let frame = getFrameElement(doc);
    while (frame) {
      doc = frame.ownerDocument;
      frame = getFrameElement(doc);
    }
    return doc;
  }(window.document));

  /**
 * An IntersectionObserver registry. This registry exists to hold a strong
 * reference to IntersectionObserver instances currently observing a target
 * element. Without this registry, instances without another reference may be
 * garbage collected.
 */
  const registry = [];

  /**
 * The signal updater for cross-origin intersection. When not null, it means
 * that the polyfill is configured to work in a cross-origin mode.
 * @type {function(DOMRect|ClientRect, DOMRect|ClientRect)}
 */
  let crossOriginUpdater = null;

  /**
 * The current cross-origin intersection. Only used in the cross-origin mode.
 * @type {DOMRect|ClientRect}
 */
  let crossOriginRect = null;

  /**
 * Creates the global IntersectionObserverEntry constructor.
 * https://w3c.github.io/IntersectionObserver/#intersection-observer-entry
 * @param {Object} entry A dictionary of instance properties.
 * @constructor
 */
  function IntersectionObserverEntry(entry) {
    this.time = entry.time;
    this.target = entry.target;
    this.rootBounds = ensureDOMRect(entry.rootBounds);
    this.boundingClientRect = ensureDOMRect(entry.boundingClientRect);
    this.intersectionRect = ensureDOMRect(entry.intersectionRect || getEmptyRect());
    this.isIntersecting = !!entry.intersectionRect;

    // Calculates the intersection ratio.
    const targetRect = this.boundingClientRect;
    const targetArea = targetRect.width * targetRect.height;
    const { intersectionRect } = this;
    const intersectionArea = intersectionRect.width * intersectionRect.height;

    // Sets intersection ratio.
    if (targetArea) {
    // Round the intersection ratio to avoid floating point math issues:
    // https://github.com/w3c/IntersectionObserver/issues/324
      this.intersectionRatio = Number((intersectionArea / targetArea).toFixed(4));
    }
    else {
    // If area is zero and is intersecting, sets to 1, otherwise to 0
      this.intersectionRatio = this.isIntersecting ? 1 : 0;
    }
  }

  /**
 * Creates the global IntersectionObserver constructor.
 * https://w3c.github.io/IntersectionObserver/#intersection-observer-interface
 * @param {Function} callback The function to be invoked after intersection
 *     changes have queued. The function is not invoked if the queue has
 *     been emptied by calling the `takeRecords` method.
 * @param {Object=} opt_options Optional configuration options.
 * @constructor
 */
  function IntersectionObserver(callback, opt_options) {
    const options = opt_options || {};

    if (typeof callback !== 'function') {
      throw new Error('callback must be a function');
    }

    if (
      options.root &&
    options.root.nodeType != 1 &&
    options.root.nodeType != 9
    ) {
      throw new Error('root must be a Document or Element');
    }

    // Binds and throttles `this._checkForIntersections`.
    this._checkForIntersections = throttle(this._checkForIntersections.bind(this), this.THROTTLE_TIMEOUT);

    // Private properties.
    this._callback = callback;
    this._observationTargets = [];
    this._queuedEntries = [];
    this._rootMarginValues = this._parseRootMargin(options.rootMargin);

    // Public properties.
    this.thresholds = this._initThresholds(options.threshold);
    this.root = options.root || null;
    this.rootMargin = this._rootMarginValues.map(function (margin) {
      return margin.value + margin.unit;
    }).join(' ');

    /** @private @const {!Array<!Document>} */
    this._monitoringDocuments = [];
    /** @private @const {!Array<function()>} */
    this._monitoringUnsubscribes = [];
  }

  /**
 * The minimum interval within which the document will be checked for
 * intersection changes.
 */
  IntersectionObserver.prototype.THROTTLE_TIMEOUT = 100;

  /**
 * The frequency in which the polyfill polls for intersection changes.
 * this can be updated on a per instance basis and must be set prior to
 * calling `observe` on the first target.
 */
  IntersectionObserver.prototype.POLL_INTERVAL = null;

  /**
 * Use a mutation observer on the root element
 * to detect intersection changes.
 */
  IntersectionObserver.prototype.USE_MUTATION_OBSERVER = true;

  /**
 * Sets up the polyfill in the cross-origin mode. The result is the
 * updater function that accepts two arguments: `boundingClientRect` and
 * `intersectionRect` - just as these fields would be available to the
 * parent via `IntersectionObserverEntry`. This function should be called
 * each time the iframe receives intersection information from the parent
 * window, e.g. via messaging.
 * @return {function(DOMRect|ClientRect, DOMRect|ClientRect)}
 */
  IntersectionObserver._setupCrossOriginUpdater = function () {
    if (!crossOriginUpdater) {
    /**
     * @param {DOMRect|ClientRect} boundingClientRect
     * @param {DOMRect|ClientRect} intersectionRect
     */
      crossOriginUpdater = function (boundingClientRect, intersectionRect) {
        if (!boundingClientRect || !intersectionRect) {
          crossOriginRect = getEmptyRect();
        }
        else {
          crossOriginRect = convertFromParentRect(boundingClientRect, intersectionRect);
        }
        registry.forEach(function (observer) {
          observer._checkForIntersections();
        });
      };
    }
    return crossOriginUpdater;
  };

  /**
 * Resets the cross-origin mode.
 */
  IntersectionObserver._resetCrossOriginUpdater = function () {
    crossOriginUpdater = null;
    crossOriginRect = null;
  };

  /**
 * Starts observing a target element for intersection changes based on
 * the thresholds values.
 * @param {Element} target The DOM element to observe.
 */
  IntersectionObserver.prototype.observe = function (target) {
    const isTargetAlreadyObserved = this._observationTargets.some(function (item) {
      return item.element == target;
    });

    if (isTargetAlreadyObserved) {
      return;
    }

    if (!(target && target.nodeType == 1)) {
      throw new Error('target must be an Element');
    }

    this._registerInstance();
    this._observationTargets.push({ element: target, entry: null });
    this._monitorIntersections(target.ownerDocument);
    this._checkForIntersections();
  };

  /**
 * Stops observing a target element for intersection changes.
 * @param {Element} target The DOM element to observe.
 */
  IntersectionObserver.prototype.unobserve = function (target) {
    this._observationTargets =
      this._observationTargets.filter(function (item) {
        return item.element != target;
      });
    this._unmonitorIntersections(target.ownerDocument);
    if (this._observationTargets.length == 0) {
      this._unregisterInstance();
    }
  };

  /**
 * Stops observing all target elements for intersection changes.
 */
  IntersectionObserver.prototype.disconnect = function () {
    this._observationTargets = [];
    this._unmonitorAllIntersections();
    this._unregisterInstance();
  };

  /**
 * Returns any queue entries that have not yet been reported to the
 * callback and clears the queue. This can be used in conjunction with the
 * callback to obtain the absolute most up-to-date intersection information.
 * @return {Array} The currently queued entries.
 */
  IntersectionObserver.prototype.takeRecords = function () {
    const records = this._queuedEntries.slice();
    this._queuedEntries = [];
    return records;
  };

  /**
 * Accepts the threshold value from the user configuration object and
 * returns a sorted array of unique threshold values. If a value is not
 * between 0 and 1 and error is thrown.
 * @private
 * @param {Array|number=} opt_threshold An optional threshold value or
 *     a list of threshold values, defaulting to [0].
 * @return {Array} A sorted list of unique and valid threshold values.
 */
  IntersectionObserver.prototype._initThresholds = function (opt_threshold) {
    let threshold = opt_threshold || [0];
    if (!Array.isArray(threshold)) threshold = [threshold];

    return threshold.sort().filter(function (t, i, a) {
      if (typeof t !== 'number' || isNaN(t) || t < 0 || t > 1) {
        throw new Error('threshold must be a number between 0 and 1 inclusively');
      }
      return t !== a[i - 1];
    });
  };

  /**
 * Accepts the rootMargin value from the user configuration object
 * and returns an array of the four margin values as an object containing
 * the value and unit properties. If any of the values are not properly
 * formatted or use a unit other than px or %, and error is thrown.
 * @private
 * @param {string=} opt_rootMargin An optional rootMargin value,
 *     defaulting to '0px'.
 * @return {Array<Object>} An array of margin objects with the keys
 *     value and unit.
 */
  IntersectionObserver.prototype._parseRootMargin = function (opt_rootMargin) {
    const marginString = opt_rootMargin || '0px';
    const margins = marginString.split(/\s+/).map(function (margin) {
      const parts = /^(-?\d*\.?\d+)(px|%)$/.exec(margin);
      if (!parts) {
        throw new Error('rootMargin must be specified in pixels or percent');
      }
      return { value: parseFloat(parts[1]), unit: parts[2] };
    });

    // Handles shorthand.
    margins[1] = margins[1] || margins[0];
    margins[2] = margins[2] || margins[0];
    margins[3] = margins[3] || margins[1];

    return margins;
  };

  /**
 * Starts polling for intersection changes if the polling is not already
 * happening, and if the page's visibility state is visible.
 * @param {!Document} doc
 * @private
 */
  IntersectionObserver.prototype._monitorIntersections = function (doc) {
    const win = doc.defaultView;
    if (!win) {
    // Already destroyed.
      return;
    }
    if (this._monitoringDocuments.indexOf(doc) != -1) {
    // Already monitoring.
      return;
    }

    // Private state for monitoring.
    const callback = this._checkForIntersections;
    let monitoringInterval = null;
    let domObserver = null;

    // If a poll interval is set, use polling instead of listening to
    // resize and scroll events or DOM mutations.
    if (this.POLL_INTERVAL) {
      monitoringInterval = win.setInterval(callback, this.POLL_INTERVAL);
    }
    else {
      addEvent(win, 'resize', callback, true);
      addEvent(doc, 'scroll', callback, true);
      if (this.USE_MUTATION_OBSERVER && 'MutationObserver' in win) {
        domObserver = new win.MutationObserver(callback);
        domObserver.observe(doc, {
          attributes: true,
          childList: true,
          characterData: true,
          subtree: true,
        });
      }
    }

    this._monitoringDocuments.push(doc);
    this._monitoringUnsubscribes.push(function () {
    // Get the window object again. When a friendly iframe is destroyed, it
    // will be null.
      const win = doc.defaultView;

      if (win) {
        if (monitoringInterval) {
          win.clearInterval(monitoringInterval);
        }
        removeEvent(win, 'resize', callback, true);
      }

      removeEvent(doc, 'scroll', callback, true);
      if (domObserver) {
        domObserver.disconnect();
      }
    });

    // Also monitor the parent.
    const rootDoc =
    (this.root && (this.root.ownerDocument || this.root)) || document;
    if (doc != rootDoc) {
      const frame = getFrameElement(doc);
      if (frame) {
        this._monitorIntersections(frame.ownerDocument);
      }
    }
  };

  /**
 * Stops polling for intersection changes.
 * @param {!Document} doc
 * @private
 */
  IntersectionObserver.prototype._unmonitorIntersections = function (doc) {
    const index = this._monitoringDocuments.indexOf(doc);
    if (index == -1) {
      return;
    }

    const rootDoc =
    (this.root && (this.root.ownerDocument || this.root)) || document;

    // Check if any dependent targets are still remaining.
    const hasDependentTargets =
      this._observationTargets.some(function (item) {
        let itemDoc = item.element.ownerDocument;
        // Target is in this context.
        if (itemDoc == doc) {
          return true;
        }
        // Target is nested in this context.
        while (itemDoc && itemDoc != rootDoc) {
          const frame = getFrameElement(itemDoc);
          itemDoc = frame && frame.ownerDocument;
          if (itemDoc == doc) {
            return true;
          }
        }
        return false;
      });
    if (hasDependentTargets) {
      return;
    }

    // Unsubscribe.
    const unsubscribe = this._monitoringUnsubscribes[index];
    this._monitoringDocuments.splice(index, 1);
    this._monitoringUnsubscribes.splice(index, 1);
    unsubscribe();

    // Also unmonitor the parent.
    if (doc != rootDoc) {
      const frame = getFrameElement(doc);
      if (frame) {
        this._unmonitorIntersections(frame.ownerDocument);
      }
    }
  };

  /**
 * Stops polling for intersection changes.
 * @param {!Document} doc
 * @private
 */
  IntersectionObserver.prototype._unmonitorAllIntersections = function () {
    const unsubscribes = this._monitoringUnsubscribes.slice(0);
    this._monitoringDocuments.length = 0;
    this._monitoringUnsubscribes.length = 0;
    for (let i = 0; i < unsubscribes.length; i++) {
      unsubscribes[i]();
    }
  };

  /**
 * Scans each observation target for intersection changes and adds them
 * to the internal entries queue. If new entries are found, it
 * schedules the callback to be invoked.
 * @private
 */
  IntersectionObserver.prototype._checkForIntersections = function () {
    if (!this.root && crossOriginUpdater && !crossOriginRect) {
    // Cross origin monitoring, but no initial data available yet.
      return;
    }

    const rootIsInDom = this._rootIsInDom();
    const rootRect = rootIsInDom ? this._getRootRect() : getEmptyRect();

    this._observationTargets.forEach(function (item) {
      const target = item.element;
      const targetRect = getBoundingClientRect(target);
      const rootContainsTarget = this._rootContainsTarget(target);
      const oldEntry = item.entry;
      const intersectionRect = rootIsInDom && rootContainsTarget &&
        this._computeTargetAndRootIntersection(target, targetRect, rootRect);

      let rootBounds = null;
      if (!this._rootContainsTarget(target)) {
        rootBounds = getEmptyRect();
      }
      else if (!crossOriginUpdater || this.root) {
        rootBounds = rootRect;
      }

      const newEntry = item.entry = new IntersectionObserverEntry({
        time: now(),
        target,
        boundingClientRect: targetRect,
        rootBounds,
        intersectionRect,
      });

      if (!oldEntry) {
        this._queuedEntries.push(newEntry);
      }
      else if (rootIsInDom && rootContainsTarget) {
      // If the new entry intersection ratio has crossed any of the
      // thresholds, add a new entry.
        if (this._hasCrossedThreshold(oldEntry, newEntry)) {
          this._queuedEntries.push(newEntry);
        }
      }
      else {
      // If the root is not in the DOM or target is not contained within
      // root but the previous entry for this target had an intersection,
      // add a new record indicating removal.
        if (oldEntry && oldEntry.isIntersecting) {
          this._queuedEntries.push(newEntry);
        }
      }
    }, this);

    if (this._queuedEntries.length) {
      this._callback(this.takeRecords(), this);
    }
  };

  /**
 * Accepts a target and root rect computes the intersection between then
 * following the algorithm in the spec.
 * TODO(philipwalton): at this time clip-path is not considered.
 * https://w3c.github.io/IntersectionObserver/#calculate-intersection-rect-algo
 * @param {Element} target The target DOM element
 * @param {Object} targetRect The bounding rect of the target.
 * @param {Object} rootRect The bounding rect of the root after being
 *     expanded by the rootMargin value.
 * @return {?Object} The final intersection rect object or undefined if no
 *     intersection is found.
 * @private
 */
  IntersectionObserver.prototype._computeTargetAndRootIntersection =
    function (target, targetRect, rootRect) {
      // If the element isn't displayed, an intersection can't happen.
      if (window.getComputedStyle(target).display == 'none') return;

      let intersectionRect = targetRect;
      let parent = getParentNode(target);
      let atRoot = false;

      while (!atRoot && parent) {
        let parentRect = null;
        const parentComputedStyle = parent.nodeType == 1 ?
          window.getComputedStyle(parent) : {};

        // If the parent isn't displayed, an intersection can't happen.
        if (parentComputedStyle.display == 'none') return null;

        if (parent == this.root || parent.nodeType == /* DOCUMENT */ 9) {
          atRoot = true;
          if (parent == this.root || parent == document) {
            if (crossOriginUpdater && !this.root) {
              if (!crossOriginRect ||
              crossOriginRect.width == 0 && crossOriginRect.height == 0) {
                // A 0-size cross-origin intersection means no-intersection.
                parent = null;
                parentRect = null;
                intersectionRect = null;
              }
              else {
                parentRect = crossOriginRect;
              }
            }
            else {
              parentRect = rootRect;
            }
          }
          else {
            // Check if there's a frame that can be navigated to.
            const frame = getParentNode(parent);
            const frameRect = frame && getBoundingClientRect(frame);
            const frameIntersect =
            frame &&
            this._computeTargetAndRootIntersection(frame, frameRect, rootRect);
            if (frameRect && frameIntersect) {
              parent = frame;
              parentRect = convertFromParentRect(frameRect, frameIntersect);
            }
            else {
              parent = null;
              intersectionRect = null;
            }
          }
        }
        else {
          // If the element has a non-visible overflow, and it's not the <body>
          // or <html> element, update the intersection rect.
          // Note: <body> and <html> cannot be clipped to a rect that's not also
          // the document rect, so no need to compute a new intersection.
          const doc = parent.ownerDocument;
          if (parent != doc.body &&
          parent != doc.documentElement &&
          parentComputedStyle.overflow != 'visible') {
            parentRect = getBoundingClientRect(parent);
          }
        }

        // If either of the above conditionals set a new parentRect,
        // calculate new intersection data.
        if (parentRect) {
          intersectionRect = computeRectIntersection(parentRect, intersectionRect);
        }
        if (!intersectionRect) break;
        parent = parent && getParentNode(parent);
      }
      return intersectionRect;
    };

  /**
 * Returns the root rect after being expanded by the rootMargin value.
 * @return {ClientRect} The expanded root rect.
 * @private
 */
  IntersectionObserver.prototype._getRootRect = function () {
    let rootRect;
    if (this.root && !isDoc(this.root)) {
      rootRect = getBoundingClientRect(this.root);
    }
    else {
    // Use <html>/<body> instead of window since scroll bars affect size.
      const doc = isDoc(this.root) ? this.root : document;
      const html = doc.documentElement;
      const { body } = doc;
      rootRect = {
        top: 0,
        left: 0,
        right: html.clientWidth || body.clientWidth,
        width: html.clientWidth || body.clientWidth,
        bottom: html.clientHeight || body.clientHeight,
        height: html.clientHeight || body.clientHeight,
      };
    }
    return this._expandRectByRootMargin(rootRect);
  };

  /**
 * Accepts a rect and expands it by the rootMargin value.
 * @param {DOMRect|ClientRect} rect The rect object to expand.
 * @return {ClientRect} The expanded rect.
 * @private
 */
  IntersectionObserver.prototype._expandRectByRootMargin = function (rect) {
    const margins = this._rootMarginValues.map(function (margin, i) {
      return margin.unit == 'px' ? margin.value :
        margin.value * (i % 2 ? rect.width : rect.height) / 100;
    });
    const newRect = {
      top: rect.top - margins[0],
      right: rect.right + margins[1],
      bottom: rect.bottom + margins[2],
      left: rect.left - margins[3],
    };
    newRect.width = newRect.right - newRect.left;
    newRect.height = newRect.bottom - newRect.top;

    return newRect;
  };

  /**
 * Accepts an old and new entry and returns true if at least one of the
 * threshold values has been crossed.
 * @param {?IntersectionObserverEntry} oldEntry The previous entry for a
 *    particular target element or null if no previous entry exists.
 * @param {IntersectionObserverEntry} newEntry The current entry for a
 *    particular target element.
 * @return {boolean} Returns true if a any threshold has been crossed.
 * @private
 */
  IntersectionObserver.prototype._hasCrossedThreshold =
    function (oldEntry, newEntry) {
      // To make comparing easier, an entry that has a ratio of 0
      // but does not actually intersect is given a value of -1
      const oldRatio = oldEntry && oldEntry.isIntersecting ?
        oldEntry.intersectionRatio || 0 : -1;
      const newRatio = newEntry.isIntersecting ?
        newEntry.intersectionRatio || 0 : -1;

      // Ignore unchanged ratios
      if (oldRatio === newRatio) return;

      for (let i = 0; i < this.thresholds.length; i++) {
        const threshold = this.thresholds[i];

        // Return true if an entry matches a threshold or if the new ratio
        // and the old ratio are on the opposite sides of a threshold.
        if (threshold == oldRatio || threshold == newRatio ||
        threshold < oldRatio !== threshold < newRatio) {
          return true;
        }
      }
    };

  /**
 * Returns whether or not the root element is an element and is in the DOM.
 * @return {boolean} True if the root element is an element and is in the DOM.
 * @private
 */
  IntersectionObserver.prototype._rootIsInDom = function () {
    return !this.root || containsDeep(document, this.root);
  };

  /**
 * Returns whether or not the target element is a child of root.
 * @param {Element} target The target element to check.
 * @return {boolean} True if the target element is a child of root.
 * @private
 */
  IntersectionObserver.prototype._rootContainsTarget = function (target) {
    const rootDoc =
    (this.root && (this.root.ownerDocument || this.root)) || document;
    return (
      containsDeep(rootDoc, target) &&
    (!this.root || rootDoc == target.ownerDocument)
    );
  };

  /**
 * Adds the instance to the global IntersectionObserver registry if it isn't
 * already present.
 * @private
 */
  IntersectionObserver.prototype._registerInstance = function () {
    if (registry.indexOf(this) < 0) {
      registry.push(this);
    }
  };

  /**
 * Removes the instance from the global IntersectionObserver registry.
 * @private
 */
  IntersectionObserver.prototype._unregisterInstance = function () {
    const index = registry.indexOf(this);
    if (index != -1) registry.splice(index, 1);
  };

  /**
 * Returns the result of the performance.now() method or null in browsers
 * that don't support the API.
 * @return {number} The elapsed time since the page was requested.
 */
  function now() {
    return window.performance && performance.now && performance.now();
  }

  /**
 * Throttles a function and delays its execution, so it's only called at most
 * once within a given time period.
 * @param {Function} fn The function to throttle.
 * @param {number} timeout The amount of time that must pass before the
 *     function can be called again.
 * @return {Function} The throttled function.
 */
  function throttle(fn, timeout) {
    let timer = null;
    return function () {
      if (!timer) {
        timer = setTimeout(function () {
          fn();
          timer = null;
        }, timeout);
      }
    };
  }

  /**
 * Adds an event handler to a DOM node ensuring cross-browser compatibility.
 * @param {Node} node The DOM node to add the event handler to.
 * @param {string} event The event name.
 * @param {Function} fn The event handler to add.
 * @param {boolean} opt_useCapture Optionally adds the even to the capture
 *     phase. Note: this only works in modern browsers.
 */
  function addEvent(node, event, fn, opt_useCapture) {
    if (typeof node.addEventListener === 'function') {
      node.addEventListener(event, fn, opt_useCapture || false);
    }
    else if (typeof node.attachEvent === 'function') {
      node.attachEvent(`on${event}`, fn);
    }
  }

  /**
 * Removes a previously added event handler from a DOM node.
 * @param {Node} node The DOM node to remove the event handler from.
 * @param {string} event The event name.
 * @param {Function} fn The event handler to remove.
 * @param {boolean} opt_useCapture If the event handler was added with this
 *     flag set to true, it should be set to true here in order to remove it.
 */
  function removeEvent(node, event, fn, opt_useCapture) {
    if (typeof node.removeEventListener === 'function') {
      node.removeEventListener(event, fn, opt_useCapture || false);
    }
    else if (typeof node.detatchEvent === 'function') {
      node.detatchEvent(`on${event}`, fn);
    }
  }

  /**
 * Returns the intersection between two rect objects.
 * @param {Object} rect1 The first rect.
 * @param {Object} rect2 The second rect.
 * @return {?Object|?ClientRect} The intersection rect or undefined if no
 *     intersection is found.
 */
  function computeRectIntersection(rect1, rect2) {
    const top = Math.max(rect1.top, rect2.top);
    const bottom = Math.min(rect1.bottom, rect2.bottom);
    const left = Math.max(rect1.left, rect2.left);
    const right = Math.min(rect1.right, rect2.right);
    const width = right - left;
    const height = bottom - top;

    return (width >= 0 && height >= 0) && {
      top,
      bottom,
      left,
      right,
      width,
      height,
    } || null;
  }

  /**
 * Shims the native getBoundingClientRect for compatibility with older IE.
 * @param {Element} el The element whose bounding rect to get.
 * @return {DOMRect|ClientRect} The (possibly shimmed) rect of the element.
 */
  function getBoundingClientRect(el) {
    let rect;

    try {
      rect = el.getBoundingClientRect();
    }
    catch (err) {
    // Ignore Windows 7 IE11 "Unspecified error"
    // https://github.com/w3c/IntersectionObserver/pull/205
    }

    if (!rect) return getEmptyRect();

    // Older IE
    if (!(rect.width && rect.height)) {
      rect = {
        top: rect.top,
        right: rect.right,
        bottom: rect.bottom,
        left: rect.left,
        width: rect.right - rect.left,
        height: rect.bottom - rect.top,
      };
    }
    return rect;
  }

  /**
 * Returns an empty rect object. An empty rect is returned when an element
 * is not in the DOM.
 * @return {ClientRect} The empty rect.
 */
  function getEmptyRect() {
    return {
      top: 0,
      bottom: 0,
      left: 0,
      right: 0,
      width: 0,
      height: 0,
    };
  }

  /**
 * Ensure that the result has all of the necessary fields of the DOMRect.
 * Specifically this ensures that `x` and `y` fields are set.
 *
 * @param {?DOMRect|?ClientRect} rect
 * @return {?DOMRect}
 */
  function ensureDOMRect(rect) {
  // A `DOMRect` object has `x` and `y` fields.
    if (!rect || 'x' in rect) {
      return rect;
    }
    // A IE's `ClientRect` type does not have `x` and `y`. The same is the case
    // for internally calculated Rect objects. For the purposes of
    // `IntersectionObserver`, it's sufficient to simply mirror `left` and `top`
    // for these fields.
    return {
      top: rect.top,
      y: rect.top,
      bottom: rect.bottom,
      left: rect.left,
      x: rect.left,
      right: rect.right,
      width: rect.width,
      height: rect.height,
    };
  }

  /**
 * Inverts the intersection and bounding rect from the parent (frame) BCR to
 * the local BCR space.
 * @param {DOMRect|ClientRect} parentBoundingRect The parent's bound client rect.
 * @param {DOMRect|ClientRect} parentIntersectionRect The parent's own intersection rect.
 * @return {ClientRect} The local root bounding rect for the parent's children.
 */
  function convertFromParentRect(parentBoundingRect, parentIntersectionRect) {
    const top = parentIntersectionRect.top - parentBoundingRect.top;
    const left = parentIntersectionRect.left - parentBoundingRect.left;
    return {
      top,
      left,
      height: parentIntersectionRect.height,
      width: parentIntersectionRect.width,
      bottom: top + parentIntersectionRect.height,
      right: left + parentIntersectionRect.width,
    };
  }

  /**
 * Checks to see if a parent element contains a child element (including inside
 * shadow DOM).
 * @param {Node} parent The parent element.
 * @param {Node} child The child element.
 * @return {boolean} True if the parent node contains the child node.
 */
  function containsDeep(parent, child) {
    let node = child;
    while (node) {
      if (node == parent) return true;

      node = getParentNode(node);
    }
    return false;
  }

  /**
 * Gets the parent node of an element or its host element if the parent node
 * is a shadow root.
 * @param {Node} node The node whose parent to get.
 * @return {Node|null} The parent node or null if no parent exists.
 */
  function getParentNode(node) {
    let parent = node.parentNode;

    if (node.nodeType == /* DOCUMENT */ 9 && node != document) {
    // If this node is a document node, look for the embedding frame.
      return getFrameElement(node);
    }

    // If the parent has element that is assigned through shadow root slot
    if (parent && parent.assignedSlot) {
      parent = parent.assignedSlot.parentNode;
    }

    if (parent && parent.nodeType == 11 && parent.host) {
    // If the parent is a shadow root, return the host element.
      return parent.host;
    }

    return parent;
  }

  /**
 * Returns true if `node` is a Document.
 * @param {!Node} node
 * @return {boolean}
 */
  function isDoc(node) {
    return node && node.nodeType === 9;
  }

  // Exposes the constructors globally.
  window.IntersectionObserver = IntersectionObserver;
  window.IntersectionObserverEntry = IntersectionObserverEntry;
}());
;
/**
 * @file
 * Video control tools.
 */

window.Leica = window.Leica || {};

(function ($, Leica) {
  /**
   * Sends arbitrary message to the video player iframe.
   *
   * @param {HTMLIFrameElement} player
   *   The player iframe.
   * @param {object} command
   *   The command data to send.
   */
  Leica.postMessageToVideoPlayer = function (player, command) {
    if (!player || !command) {
      return;
    }

    player.contentWindow.postMessage(JSON.stringify(command), '*');
  };

  /**
   * Sends video player command to current slide of the Slick slider.
   *
   * @param {object} slick
   *   The Slick slider instance.
   * @param {string} [command]
   *   The command name. Omit to send "pause".
   */
  Leica.postToCurrentSlickVideo = function (slick, command) {
    const $iframe = slick.$slider
      .find('.slick-current .media-oembed-content[src]');
    if (!$iframe.length) {
      return;
    }

    Leica.postToLazyOembedVideo($iframe, command);
  };

  /**
   * Sends video player command to the lazy-loaded oEmbed iframe.
   *
   * @param {jQuery} $iframe
   *   The iframe jQuery object.
   * @param {string} command
   *   The command name. Omit to send "pause".
   */
  Leica.postToLazyOembedVideo = function ($iframe, command) {
    command = command || 'pause';

    const $oembed = $iframe.closest('.oembed-lazyload');
    if (!$oembed.length) {
      return;
    }

    if ($oembed.is('.oembed-lazyload--vimeo')) {
      if (command === 'pause') {
        Leica.postMessageToVideoPlayer($iframe[0], {
          method: 'pause',
          value: 1,
        });
      }
    }
    else if ($oembed.is('.oembed-lazyload--youtube')) {
      if (command === 'pause') {
        Leica.postMessageToVideoPlayer($iframe[0], {
          event: 'command',
          func: 'pauseVideo',
        });
      }
    }
  };
}(jQuery, window.Leica));
;
/**
 * @file
 * Provides behavior for automatic video pausing.
 */

(function (Drupal, $, Leica) {
  if (!window.IntersectionObserver) {
    return;
  }

  Drupal.behaviors.leicaVideoAutoPausing = {

    attach(context) {
      const that = this;

      $('.media-oembed-content', context)
        .once('leica-video-auto-pause')
        .each(function () {
          that.intersectionObserver.observe(this);
        });
    },

    detach(context) {
      const that = this;

      $('.media-oembed-content', context)
        .findOnce('leica-video-auto-pause')
        .each(function () {
          that.intersectionObserver.unobserve(this);
        });
    },

    onIntersectionChange(entries) {
      $.each(entries, function () {
        const $element = $(this.target);
        const isVisible = !!this.isIntersecting;
        const wasVisible = $element.data('leica-video-was-visible');
        $element.data('leica-video-was-visible', isVisible);

        // This callback is called at the moment we attach the observer to it,
        // this way we're able to init current state.
        if (wasVisible == null) {
          // That's just an initial call, nothing to do here.
          return;
        }

        const isHiding = (wasVisible && !isVisible);
        if (!isHiding || !$element.is('iframe[src]')) {
          return;
        }

        Leica.postToLazyOembedVideo($element, 'pause');
      });
    },

  };

  Drupal.behaviors.leicaVideoAutoPausing.intersectionObserver = new IntersectionObserver(
    Drupal.behaviors.leicaVideoAutoPausing.onIntersectionChange,
    {
      root: null,
      threshold: 0,
    },
  );
}(Drupal, jQuery, Leica));
;
!function(i){"use strict";"function"==typeof define&&define.amd?define(["jquery"],i):"undefined"!=typeof exports?module.exports=i(require("jquery")):i(jQuery)}(function(d){"use strict";var s,l=window.Slick||{};s=0,(l=function(i,e){var t,o=this;o.defaults={adaptiveHeight:!1,appendArrows:d(i),appendDots:d(i),arrows:!0,arrowsPlacement:null,asNavFor:null,prevArrow:'<button class="slick-prev" type="button"><span class="slick-prev-icon" aria-hidden="true"></span><span class="slick-sr-only">Previous</span></button>',nextArrow:'<button class="slick-next" type="button"><span class="slick-next-icon" aria-hidden="true"></span><span class="slick-sr-only">Next</span></button>',autoplay:!1,autoplaySpeed:3e3,centerMode:!1,centerPadding:"50px",cssEase:"ease",customPaging:function(i,e){return d('<button type="button"><span class="slick-dot-icon" aria-hidden="true"></span><span class="slick-sr-only">Go to slide '+(e+1)+"</span></button>")},dots:!1,dotsClass:"slick-dots",draggable:!0,easing:"linear",edgeFriction:.35,fade:!1,infinite:!0,initialSlide:0,instructionsText:null,lazyLoad:"ondemand",mobileFirst:!1,playIcon:'<span class="slick-play-icon" aria-hidden="true"></span>',pauseIcon:'<span class="slick-pause-icon" aria-hidden="true"></span>',pauseOnHover:!0,pauseOnFocus:!0,pauseOnDotsHover:!1,regionLabel:"carousel",respondTo:"window",responsive:null,rows:1,rtl:!1,slide:"",slidesPerRow:1,slidesToShow:1,slidesToScroll:1,speed:500,swipe:!0,swipeToSlide:!1,touchMove:!0,touchThreshold:5,useAutoplayToggleButton:!0,useCSS:!0,useGroupRole:!0,useTransform:!0,variableWidth:!1,vertical:!1,verticalSwiping:!1,waitForAnimate:!0,zIndex:1e3},o.initials={animating:!1,dragging:!1,autoPlayTimer:null,currentDirection:0,currentLeft:null,currentSlide:0,direction:1,$dots:null,$instructionsText:null,listWidth:null,listHeight:null,loadIndex:0,$nextArrow:null,$pauseButton:null,$pauseIcon:null,$playIcon:null,$prevArrow:null,scrolling:!1,slideCount:null,slideWidth:null,$slideTrack:null,$slides:null,sliding:!1,slideOffset:0,swipeLeft:null,swiping:!1,$list:null,touchObject:{},transformsEnabled:!1,unslicked:!1},d.extend(o,o.initials),o.activeBreakpoint=null,o.animType=null,o.animProp=null,o.breakpoints=[],o.breakpointSettings=[],o.cssTransitions=!1,o.focussed=!1,o.interrupted=!1,o.hidden="hidden",o.paused=!0,o.positionProp=null,o.respondTo=null,o.rowCount=1,o.shouldClick=!0,o.$slider=d(i),o.$slidesCache=null,o.transformType=null,o.transitionType=null,o.visibilityChange="visibilitychange",o.windowWidth=0,o.windowTimer=null,t=d(i).data("slick")||{},o.options=d.extend({},o.defaults,e,t),o.currentSlide=o.options.initialSlide,o.originalSettings=o.options,void 0!==document.mozHidden?(o.hidden="mozHidden",o.visibilityChange="mozvisibilitychange"):void 0!==document.webkitHidden&&(o.hidden="webkitHidden",o.visibilityChange="webkitvisibilitychange"),o.autoPlay=d.proxy(o.autoPlay,o),o.autoPlayClear=d.proxy(o.autoPlayClear,o),o.autoPlayIterator=d.proxy(o.autoPlayIterator,o),o.autoPlayToggleHandler=d.proxy(o.autoPlayToggleHandler,o),o.changeSlide=d.proxy(o.changeSlide,o),o.clickHandler=d.proxy(o.clickHandler,o),o.selectHandler=d.proxy(o.selectHandler,o),o.setPosition=d.proxy(o.setPosition,o),o.swipeHandler=d.proxy(o.swipeHandler,o),o.dragHandler=d.proxy(o.dragHandler,o),o.instanceUid=s++,o.htmlExpr=/^(?:\s*(<[\w\W]+>)[^>]*)$/,o.registerBreakpoints(),o.init(!0)}).prototype.addSlide=l.prototype.slickAdd=function(i,e,t){var o=this;if("boolean"==typeof e)t=e,e=null;else if(e<0||e>=o.slideCount)return!1;o.unload(),"number"==typeof e?0===e&&0===o.$slides.length?d(i).appendTo(o.$slideTrack):t?d(i).insertBefore(o.$slides.eq(e)):d(i).insertAfter(o.$slides.eq(e)):!0===t?d(i).prependTo(o.$slideTrack):d(i).appendTo(o.$slideTrack),o.$slides=o.$slideTrack.children(this.options.slide),o.$slideTrack.children(this.options.slide).detach(),o.$slideTrack.append(o.$slides),o.$slides.each(function(i,e){d(e).attr("data-slick-index",i),d(e).attr("role","group"),d(e).attr("aria-label","slide "+i)}),o.$slidesCache=o.$slides,o.reinit()},l.prototype.animateHeight=function(){var i,e=this;1===e.options.slidesToShow&&!0===e.options.adaptiveHeight&&!1===e.options.vertical&&(i=e.$slides.eq(e.currentSlide).outerHeight(!0),e.$list.animate({height:i},e.options.speed))},l.prototype.animateSlide=function(i,e){var t={},o=this;o.animateHeight(),!0===o.options.rtl&&!1===o.options.vertical&&(i=-i),!1===o.transformsEnabled?!1===o.options.vertical?o.$slideTrack.animate({left:i},o.options.speed,o.options.easing,e):o.$slideTrack.animate({top:i},o.options.speed,o.options.easing,e):!1===o.cssTransitions?(!0===o.options.rtl&&(o.currentLeft=-o.currentLeft),d({animStart:o.currentLeft}).animate({animStart:i},{duration:o.options.speed,easing:o.options.easing,step:function(i){i=Math.ceil(i),!1===o.options.vertical?t[o.animType]="translate("+i+"px, 0px)":t[o.animType]="translate(0px,"+i+"px)",o.$slideTrack.css(t)},complete:function(){e&&e.call()}})):(o.applyTransition(),i=Math.ceil(i),!1===o.options.vertical?t[o.animType]="translate3d("+i+"px, 0px, 0px)":t[o.animType]="translate3d(0px,"+i+"px, 0px)",o.$slideTrack.css(t),e&&setTimeout(function(){o.disableTransition(),e.call()},o.options.speed))},l.prototype.getNavTarget=function(){var i=this.options.asNavFor;return i&&null!==i&&(i=d(i).not(this.$slider)),i},l.prototype.asNavFor=function(e){var i=this.getNavTarget();null!==i&&"object"==typeof i&&i.each(function(){var i=d(this).slick("getSlick");i.unslicked||i.slideHandler(e,!0)})},l.prototype.applyTransition=function(i){var e=this,t={};!1===e.options.fade?t[e.transitionType]=e.transformType+" "+e.options.speed+"ms "+e.options.cssEase:t[e.transitionType]="opacity "+e.options.speed+"ms "+e.options.cssEase,!1===e.options.fade?e.$slideTrack.css(t):e.$slides.eq(i).css(t)},l.prototype.autoPlay=function(){var i=this;i.autoPlayClear(),i.slideCount>i.options.slidesToShow&&(i.autoPlayTimer=setInterval(i.autoPlayIterator,i.options.autoplaySpeed))},l.prototype.autoPlayClear=function(){this.autoPlayTimer&&clearInterval(this.autoPlayTimer)},l.prototype.autoPlayIterator=function(){var i=this,e=i.currentSlide+i.options.slidesToScroll;i.paused||i.interrupted||i.focussed||(!1===i.options.infinite&&(1===i.direction&&i.currentSlide+1===i.slideCount-1?i.direction=0:0===i.direction&&(e=i.currentSlide-i.options.slidesToScroll,i.currentSlide-1==0&&(i.direction=1))),i.slideHandler(e))},l.prototype.autoPlayToggleHandler=function(){var i=this;i.paused?(i.$playIcon.css("display","none"),i.$pauseIcon.css("display","inline"),i.$pauseButton.find(".slick-play-text").attr("style","display: none"),i.$pauseButton.find(".slick-pause-text").removeAttr("style"),i.slickPlay()):(i.$playIcon.css("display","inline"),i.$pauseIcon.css("display","none"),i.$pauseButton.find(".slick-play-text").removeAttr("style"),i.$pauseButton.find(".slick-pause-text").attr("style","display: none"),i.slickPause())},l.prototype.buildArrows=function(){var i=this;if(!0===i.options.arrows)if(i.$prevArrow=d(i.options.prevArrow).addClass("slick-arrow"),i.$nextArrow=d(i.options.nextArrow).addClass("slick-arrow"),i.slideCount>i.options.slidesToShow){if(i.htmlExpr.test(i.options.prevArrow))if(null!=i.options.arrowsPlacement)switch(i.options.arrowsPlacement){case"beforeSlides":case"split":console.log("test"),i.$prevArrow.prependTo(i.options.appendArrows);break;case"afterSlides":i.$prevArrow.appendTo(i.options.appendArrows)}else i.$prevArrow.prependTo(i.options.appendArrows);if(i.htmlExpr.test(i.options.nextArrow))if(null!=i.options.arrowsPlacement)switch(i.options.arrowsPlacement){case"beforeSlides":console.log("test2"),i.$prevArrow.after(i.$nextArrow);break;case"afterSlides":case"split":i.$nextArrow.appendTo(i.options.appendArrows)}else i.$nextArrow.appendTo(i.options.appendArrows);!0!==i.options.infinite&&i.$prevArrow.addClass("slick-disabled").prop("disabled",!0)}else i.$prevArrow.add(i.$nextArrow).addClass("slick-hidden").prop("disabled",!0)},l.prototype.buildDots=function(){var i,e,t=this;if(!0===t.options.dots&&t.slideCount>t.options.slidesToShow){for(t.$slider.addClass("slick-dotted"),e=d("<ul />").addClass(t.options.dotsClass),i=0;i<=t.getDotCount();i+=1)e.append(d("<li />").append(t.options.customPaging.call(this,t,i)));t.$dots=e.appendTo(t.options.appendDots),t.$dots.find("li").first().addClass("slick-active")}},l.prototype.buildOut=function(){var t=this;t.$slides=t.$slider.children(t.options.slide+":not(.slick-cloned)").addClass("slick-slide"),t.slideCount=t.$slides.length,t.$slides.each(function(i,e){d(e).attr("data-slick-index",i).data("originalStyling",d(e).attr("style")||""),t.options.useGroupRole&&d(e).attr("role","group").attr("aria-label","slide "+(i+1))}),t.$slider.addClass("slick-slider"),t.$slider.attr("role","region"),t.$slider.attr("aria-label",t.options.regionLabel),t.$slideTrack=0===t.slideCount?d('<div class="slick-track"/>').appendTo(t.$slider):t.$slides.wrapAll('<div class="slick-track"/>').parent(),t.$list=t.$slideTrack.wrap('<div class="slick-list"/>').parent(),t.$slideTrack.css("opacity",0),!0!==t.options.centerMode&&!0!==t.options.swipeToSlide||(t.options.slidesToScroll=1),d("img[data-lazy]",t.$slider).not("[src]").addClass("slick-loading"),t.setupInfinite(),t.buildArrows(),t.buildDots(),t.updateDots(),t.setSlideClasses("number"==typeof t.currentSlide?t.currentSlide:0),!0===t.options.draggable&&t.$list.addClass("draggable"),t.options.autoplay&&t.options.useAutoplayToggleButton&&(t.$pauseIcon=d(t.options.pauseIcon).attr("aria-hidden",!0),t.$playIcon=d(t.options.playIcon).attr("aria-hidden",!0),t.$pauseButton=d('<button type="button" class="slick-autoplay-toggle-button">'),t.$pauseButton.append(t.$pauseIcon),t.$pauseButton.append(t.$playIcon.css("display","none")),t.$pauseButton.append(d('<span class="slick-pause-text slick-sr-only">Pause</span>')),t.$pauseButton.append(d('<span class="slick-play-text slick-sr-only" style="display: none">Play</span>')),t.$pauseButton.prependTo(t.$slider)),null!=t.options.instructionsText&&""!=t.options.instructionsText&&(t.$instructionsText=d('<p class="slick-instructions slick-sr-only">'+t.options.instructionsText+"</p>"),t.$instructionsText.prependTo(t.$slider))},l.prototype.buildRows=function(){var i,e,t,o=this,s=document.createDocumentFragment(),n=o.$slider.children();if(0<o.options.rows){for(t=o.options.slidesPerRow*o.options.rows,e=Math.ceil(n.length/t),i=0;i<e;i++){for(var l=document.createElement("div"),r=0;r<o.options.rows;r++){for(var a=document.createElement("div"),d=0;d<o.options.slidesPerRow;d++){var p=i*t+(r*o.options.slidesPerRow+d);n.get(p)&&a.appendChild(n.get(p))}l.appendChild(a)}s.appendChild(l)}o.$slider.empty().append(s),o.$slider.children().children().children().css({width:100/o.options.slidesPerRow+"%",display:"inline-block"})}},l.prototype.checkResponsive=function(i,e){var t,o,s,n=this,l=!1,r=n.$slider.width(),a=window.innerWidth||d(window).width();if("window"===n.respondTo?s=a:"slider"===n.respondTo?s=r:"min"===n.respondTo&&(s=Math.min(a,r)),n.options.responsive&&n.options.responsive.length&&null!==n.options.responsive){for(t in o=null,n.breakpoints)n.breakpoints.hasOwnProperty(t)&&(!1===n.originalSettings.mobileFirst?s<n.breakpoints[t]&&(o=n.breakpoints[t]):s>n.breakpoints[t]&&(o=n.breakpoints[t]));null!==o?null!==n.activeBreakpoint&&o===n.activeBreakpoint&&!e||(n.activeBreakpoint=o,"unslick"===n.breakpointSettings[o]?n.unslick(o):(n.options=d.extend({},n.originalSettings,n.breakpointSettings[o]),!0===i&&(n.currentSlide=n.options.initialSlide),n.refresh(i)),l=o):null!==n.activeBreakpoint&&(n.activeBreakpoint=null,n.options=n.originalSettings,!0===i&&(n.currentSlide=n.options.initialSlide),n.refresh(i),l=o),i||!1===l||n.$slider.trigger("breakpoint",[n,l])}},l.prototype.changeSlide=function(i,e){var t,o,s=this,n=d(i.currentTarget);switch(n.is("a")&&i.preventDefault(),n.is("li")||(n=n.closest("li")),t=s.slideCount%s.options.slidesToScroll!=0?0:(s.slideCount-s.currentSlide)%s.options.slidesToScroll,i.data.message){case"previous":o=0==t?s.options.slidesToScroll:s.options.slidesToShow-t,s.slideCount>s.options.slidesToShow&&s.slideHandler(s.currentSlide-o,!1,e);break;case"next":o=0==t?s.options.slidesToScroll:t,s.slideCount>s.options.slidesToShow&&s.slideHandler(s.currentSlide+o,!1,e);break;case"index":var l=0===i.data.index?0:i.data.index||n.index()*s.options.slidesToScroll;s.slideHandler(s.checkNavigable(l),!1,e),n.children().trigger("focus");break;default:return}},l.prototype.checkNavigable=function(i){var e=this.getNavigableIndexes(),t=0;if(i>e[e.length-1])i=e[e.length-1];else for(var o in e){if(i<e[o]){i=t;break}t=e[o]}return i},l.prototype.cleanUpEvents=function(){var i=this;i.options.autoplay&&i.options.useAutoplayToggleButton&&i.$pauseButton.off("click.slick",i.autoPlayToggleHandler),i.options.dots&&null!==i.$dots&&d("li",i.$dots).off("click.slick",i.changeSlide).off("mouseenter.slick",d.proxy(i.interrupt,i,!0)).off("mouseleave.slick",d.proxy(i.interrupt,i,!1)),i.$slider.off("focus.slick blur.slick"),!0===i.options.arrows&&i.slideCount>i.options.slidesToShow&&(i.$prevArrow&&i.$prevArrow.off("click.slick",i.changeSlide),i.$nextArrow&&i.$nextArrow.off("click.slick",i.changeSlide)),i.$list.off("touchstart.slick mousedown.slick",i.swipeHandler),i.$list.off("touchmove.slick mousemove.slick",i.swipeHandler),i.$list.off("touchend.slick mouseup.slick",i.swipeHandler),i.$list.off("touchcancel.slick mouseleave.slick",i.swipeHandler),i.$list.off("click.slick",i.clickHandler),d(document).off(i.visibilityChange,i.visibility),i.cleanUpSlideEvents(),d(window).off("orientationchange.slick.slick-"+i.instanceUid,i.orientationChange),d(window).off("resize.slick.slick-"+i.instanceUid,i.resize),d("[draggable!=true]",i.$slideTrack).off("dragstart",i.preventDefault),d(window).off("load.slick.slick-"+i.instanceUid,i.setPosition)},l.prototype.cleanUpSlideEvents=function(){var i=this;i.$list.off("mouseenter.slick",d.proxy(i.interrupt,i,!0)),i.$list.off("mouseleave.slick",d.proxy(i.interrupt,i,!1))},l.prototype.cleanUpRows=function(){var i;0<this.options.rows&&((i=this.$slides.children().children()).removeAttr("style"),this.$slider.empty().append(i))},l.prototype.clickHandler=function(i){!1===this.shouldClick&&(i.stopImmediatePropagation(),i.stopPropagation(),i.preventDefault())},l.prototype.destroy=function(i){var e=this;e.autoPlayClear(),e.touchObject={},e.cleanUpEvents(),d(".slick-cloned",e.$slider).detach(),e.options.autoplay&&e.options.useAutoplayToggleButton&&e.$pauseButton.remove(),e.$dots&&e.$dots.remove(),e.$prevArrow&&e.$prevArrow.length&&(e.$prevArrow.removeClass("slick-disabled slick-arrow slick-hidden").prop("disabled",!1).css("display",""),e.htmlExpr.test(e.options.prevArrow)&&e.$prevArrow.remove()),e.$nextArrow&&e.$nextArrow.length&&(e.$nextArrow.removeClass("slick-disabled slick-arrow slick-hidden").prop("disabled",!1).css("display",""),e.htmlExpr.test(e.options.nextArrow)&&e.$nextArrow.remove()),e.$slides&&(e.$slides.removeClass("slick-slide slick-active slick-center slick-visible slick-current").removeAttr("aria-hidden").removeAttr("data-slick-index").each(function(){d(this).attr("style",d(this).data("originalStyling"))}),e.$slideTrack.children(this.options.slide).detach(),e.$slideTrack.detach(),e.$list.detach(),e.$slider.append(e.$slides)),e.cleanUpRows(),e.$slider.removeClass("slick-slider"),e.$slider.removeClass("slick-initialized"),e.$slider.removeClass("slick-dotted"),e.unslicked=!0,i||e.$slider.trigger("destroy",[e])},l.prototype.disableTransition=function(i){var e={};e[this.transitionType]="",!1===this.options.fade?this.$slideTrack.css(e):this.$slides.eq(i).css(e)},l.prototype.fadeSlide=function(i,e){var t=this;!1===t.cssTransitions?(t.$slides.eq(i).css({zIndex:t.options.zIndex}),t.$slides.eq(i).animate({opacity:1},t.options.speed,t.options.easing,e)):(t.applyTransition(i),t.$slides.eq(i).css({opacity:1,zIndex:t.options.zIndex}),e&&setTimeout(function(){t.disableTransition(i),e.call()},t.options.speed))},l.prototype.fadeSlideOut=function(i){var e=this;!1===e.cssTransitions?e.$slides.eq(i).animate({opacity:0,zIndex:e.options.zIndex-2},e.options.speed,e.options.easing):(e.applyTransition(i),e.$slides.eq(i).css({opacity:0,zIndex:e.options.zIndex-2}))},l.prototype.filterSlides=l.prototype.slickFilter=function(i){var e=this;null!==i&&(e.$slidesCache=e.$slides,e.unload(),e.$slideTrack.children(this.options.slide).detach(),e.$slidesCache.filter(i).appendTo(e.$slideTrack),e.reinit())},l.prototype.focusHandler=function(){var t=this;t.$slider.off("focus.slick blur.slick").on("focus.slick","*",function(i){var e=d(this);setTimeout(function(){t.options.pauseOnFocus&&e.is(":focus")&&(t.focussed=!0,t.autoPlay())},0)}).on("blur.slick","*",function(i){d(this);t.options.pauseOnFocus&&(t.focussed=!1,t.autoPlay())})},l.prototype.getCurrent=l.prototype.slickCurrentSlide=function(){return this.currentSlide},l.prototype.getDotCount=function(){var i=this,e=0,t=0,o=0;if(!0===i.options.infinite)if(i.slideCount<=i.options.slidesToShow)++o;else for(;e<i.slideCount;)++o,e=t+i.options.slidesToScroll,t+=i.options.slidesToScroll<=i.options.slidesToShow?i.options.slidesToScroll:i.options.slidesToShow;else if(!0===i.options.centerMode)o=i.slideCount;else if(i.options.asNavFor)for(;e<i.slideCount;)++o,e=t+i.options.slidesToScroll,t+=i.options.slidesToScroll<=i.options.slidesToShow?i.options.slidesToScroll:i.options.slidesToShow;else o=1+Math.ceil((i.slideCount-i.options.slidesToShow)/i.options.slidesToScroll);return o-1},l.prototype.getLeft=function(i){var e,t,o,s,n=this,l=0;return n.slideOffset=0,t=n.$slides.first().outerHeight(!0),!0===n.options.infinite?(n.slideCount>n.options.slidesToShow&&(n.slideOffset=n.slideWidth*n.options.slidesToShow*-1,s=-1,!0===n.options.vertical&&!0===n.options.centerMode&&(2===n.options.slidesToShow?s=-1.5:1===n.options.slidesToShow&&(s=-2)),l=t*n.options.slidesToShow*s),n.slideCount%n.options.slidesToScroll!=0&&i+n.options.slidesToScroll>n.slideCount&&n.slideCount>n.options.slidesToShow&&(l=i>n.slideCount?(n.slideOffset=(n.options.slidesToShow-(i-n.slideCount))*n.slideWidth*-1,(n.options.slidesToShow-(i-n.slideCount))*t*-1):(n.slideOffset=n.slideCount%n.options.slidesToScroll*n.slideWidth*-1,n.slideCount%n.options.slidesToScroll*t*-1))):i+n.options.slidesToShow>n.slideCount&&(n.slideOffset=(i+n.options.slidesToShow-n.slideCount)*n.slideWidth,l=(i+n.options.slidesToShow-n.slideCount)*t),n.slideCount<=n.options.slidesToShow&&(l=n.slideOffset=0),!0===n.options.centerMode&&n.slideCount<=n.options.slidesToShow?n.slideOffset=n.slideWidth*Math.floor(n.options.slidesToShow)/2-n.slideWidth*n.slideCount/2:!0===n.options.centerMode&&!0===n.options.infinite?n.slideOffset+=n.slideWidth*Math.floor(n.options.slidesToShow/2)-n.slideWidth:!0===n.options.centerMode&&(n.slideOffset=0,n.slideOffset+=n.slideWidth*Math.floor(n.options.slidesToShow/2)),e=!1===n.options.vertical?i*n.slideWidth*-1+n.slideOffset:i*t*-1+l,!0===n.options.variableWidth&&(o=n.slideCount<=n.options.slidesToShow||!1===n.options.infinite?n.$slideTrack.children(".slick-slide").eq(i):n.$slideTrack.children(".slick-slide").eq(i+n.options.slidesToShow),e=!0===n.options.rtl?o[0]?-1*(n.$slideTrack.width()-o[0].offsetLeft-o.width()):0:o[0]?-1*o[0].offsetLeft:0,!0===n.options.centerMode&&(o=n.slideCount<=n.options.slidesToShow||!1===n.options.infinite?n.$slideTrack.children(".slick-slide").eq(i):n.$slideTrack.children(".slick-slide").eq(i+n.options.slidesToShow+1),e=!0===n.options.rtl?o[0]?-1*(n.$slideTrack.width()-o[0].offsetLeft-o.width()):0:o[0]?-1*o[0].offsetLeft:0,e+=(n.$list.width()-o.outerWidth())/2)),e},l.prototype.getOption=l.prototype.slickGetOption=function(i){return this.options[i]},l.prototype.getNavigableIndexes=function(){for(var i=this,e=0,t=0,o=[],s=!1===i.options.infinite?i.slideCount:(e=-1*i.options.slidesToScroll,t=-1*i.options.slidesToScroll,2*i.slideCount);e<s;)o.push(e),e=t+i.options.slidesToScroll,t+=i.options.slidesToScroll<=i.options.slidesToShow?i.options.slidesToScroll:i.options.slidesToShow;return o},l.prototype.getSlick=function(){return this},l.prototype.getSlideCount=function(){var s,n=this,i=!0===n.options.centerMode?Math.floor(n.$list.width()/2):0,l=-1*n.swipeLeft+i;return!0===n.options.swipeToSlide?(n.$slideTrack.find(".slick-slide").each(function(i,e){var t=d(e).outerWidth(),o=e.offsetLeft;if(!0!==n.options.centerMode&&(o+=t/2),l<o+t)return s=e,!1}),Math.abs(d(s).attr("data-slick-index")-n.currentSlide)||1):n.options.slidesToScroll},l.prototype.goTo=l.prototype.slickGoTo=function(i,e){this.changeSlide({data:{message:"index",index:parseInt(i)}},e)},l.prototype.init=function(i){var e=this;d(e.$slider).hasClass("slick-initialized")||(d(e.$slider).addClass("slick-initialized"),e.buildRows(),e.buildOut(),e.setProps(),e.startLoad(),e.loadSlider(),e.initializeEvents(),e.updateArrows(),e.updateDots(),e.checkResponsive(!0),e.focusHandler()),i&&e.$slider.trigger("init",[e]),e.options.autoplay&&(e.paused=!1,e.autoPlay()),e.updateSlideVisibility(),null!=e.options.accessibility&&console.warn("accessibility setting is no longer supported."),null!=e.options.focusOnChange&&console.warn("focusOnChange is no longer supported."),null!=e.options.focusOnSelect&&console.warn("focusOnSelect is no longer supported.")},l.prototype.initArrowEvents=function(){var i=this;!0===i.options.arrows&&i.slideCount>i.options.slidesToShow&&(i.$prevArrow.off("click.slick").on("click.slick",{message:"previous"},i.changeSlide),i.$nextArrow.off("click.slick").on("click.slick",{message:"next"},i.changeSlide))},l.prototype.initDotEvents=function(){var i=this;!0===i.options.dots&&i.slideCount>i.options.slidesToShow&&d("li",i.$dots).on("click.slick",{message:"index"},i.changeSlide),!0===i.options.dots&&!0===i.options.pauseOnDotsHover&&i.slideCount>i.options.slidesToShow&&d("li",i.$dots).on("mouseenter.slick",d.proxy(i.interrupt,i,!0)).on("mouseleave.slick",d.proxy(i.interrupt,i,!1))},l.prototype.initSlideEvents=function(){var i=this;i.options.pauseOnHover&&(i.$list.on("mouseenter.slick",d.proxy(i.interrupt,i,!0)),i.$list.on("mouseleave.slick",d.proxy(i.interrupt,i,!1)))},l.prototype.initializeEvents=function(){var i=this;i.initArrowEvents(),i.initDotEvents(),i.initSlideEvents(),i.options.autoplay&&i.options.useAutoplayToggleButton&&i.$pauseButton.on("click.slick",i.autoPlayToggleHandler),i.$list.on("touchstart.slick mousedown.slick",{action:"start"},i.swipeHandler),i.$list.on("touchmove.slick mousemove.slick",{action:"move"},i.swipeHandler),i.$list.on("touchend.slick mouseup.slick",{action:"end"},i.swipeHandler),i.$list.on("touchcancel.slick mouseleave.slick",{action:"end"},i.swipeHandler),i.$list.on("click.slick",i.clickHandler),d(document).on(i.visibilityChange,d.proxy(i.visibility,i)),d(window).on("orientationchange.slick.slick-"+i.instanceUid,d.proxy(i.orientationChange,i)),d(window).on("resize.slick.slick-"+i.instanceUid,d.proxy(i.resize,i)),d("[draggable!=true]",i.$slideTrack).on("dragstart",i.preventDefault),d(window).on("load.slick.slick-"+i.instanceUid,i.setPosition),d(i.setPosition)},l.prototype.initUI=function(){var i=this;!0===i.options.arrows&&i.slideCount>i.options.slidesToShow&&(i.$prevArrow.show(),i.$nextArrow.show()),!0===i.options.dots&&i.slideCount>i.options.slidesToShow&&i.$dots.show()},l.prototype.lazyLoad=function(){var i,e,t,n=this;function o(i){d("img[data-lazy]",i).each(function(){var i=d(this),e=d(this).attr("data-lazy"),t=d(this).attr("data-srcset"),o=d(this).attr("data-sizes")||n.$slider.attr("data-sizes"),s=document.createElement("img");s.onload=function(){i.animate({opacity:0},100,function(){t&&(i.attr("srcset",t),o&&i.attr("sizes",o)),i.attr("src",e).animate({opacity:1},200,function(){i.removeAttr("data-lazy data-srcset data-sizes").removeClass("slick-loading")}),n.$slider.trigger("lazyLoaded",[n,i,e])})},s.onerror=function(){i.removeAttr("data-lazy").removeClass("slick-loading").addClass("slick-lazyload-error"),n.$slider.trigger("lazyLoadError",[n,i,e])},s.src=e})}if(!0===n.options.centerMode?t=!0===n.options.infinite?(e=n.currentSlide+(n.options.slidesToShow/2+1))+n.options.slidesToShow+2:(e=Math.max(0,n.currentSlide-(n.options.slidesToShow/2+1)),n.options.slidesToShow/2+1+2+n.currentSlide):(e=n.options.infinite?n.options.slidesToShow+n.currentSlide:n.currentSlide,t=Math.ceil(e+n.options.slidesToShow),!0===n.options.fade&&(0<e&&e--,t<=n.slideCount&&t++)),i=n.$slider.find(".slick-slide").slice(e,t),"anticipated"===n.options.lazyLoad)for(var s=e-1,l=t,r=n.$slider.find(".slick-slide"),a=0;a<n.options.slidesToScroll;a++)s<0&&(s=n.slideCount-1),i=(i=i.add(r.eq(s))).add(r.eq(l)),s--,l++;o(i),n.slideCount<=n.options.slidesToShow?o(n.$slider.find(".slick-slide")):n.currentSlide>=n.slideCount-n.options.slidesToShow?o(n.$slider.find(".slick-cloned").slice(0,n.options.slidesToShow)):0===n.currentSlide&&o(n.$slider.find(".slick-cloned").slice(-1*n.options.slidesToShow))},l.prototype.loadSlider=function(){var i=this;i.setPosition(),i.$slideTrack.css({opacity:1}),i.$slider.removeClass("slick-loading"),i.initUI(),"progressive"===i.options.lazyLoad&&i.progressiveLazyLoad()},l.prototype.next=l.prototype.slickNext=function(){this.changeSlide({data:{message:"next"}})},l.prototype.orientationChange=function(){this.checkResponsive(),this.setPosition()},l.prototype.pause=l.prototype.slickPause=function(){this.autoPlayClear(),this.paused=!0},l.prototype.play=l.prototype.slickPlay=function(){var i=this;i.autoPlay(),i.options.autoplay=!0,i.paused=!1,i.focussed=!1,i.interrupted=!1},l.prototype.postSlide=function(i){var e=this;e.unslicked||(e.$slider.trigger("afterChange",[e,i]),e.animating=!1,e.slideCount>e.options.slidesToShow&&e.setPosition(),e.swipeLeft=null,e.options.autoplay&&e.autoPlay(),e.updateSlideVisibility())},l.prototype.prev=l.prototype.slickPrev=function(){this.changeSlide({data:{message:"previous"}})},l.prototype.preventDefault=function(i){i.preventDefault()},l.prototype.progressiveLazyLoad=function(i){i=i||1;var e,t,o,s,n,l=this,r=d("img[data-lazy]",l.$slider);r.length?(e=r.first(),t=e.attr("data-lazy"),o=e.attr("data-srcset"),s=e.attr("data-sizes")||l.$slider.attr("data-sizes"),(n=document.createElement("img")).onload=function(){o&&(e.attr("srcset",o),s&&e.attr("sizes",s)),e.attr("src",t).removeAttr("data-lazy data-srcset data-sizes").removeClass("slick-loading"),!0===l.options.adaptiveHeight&&l.setPosition(),l.$slider.trigger("lazyLoaded",[l,e,t]),l.progressiveLazyLoad()},n.onerror=function(){i<3?setTimeout(function(){l.progressiveLazyLoad(i+1)},500):(e.removeAttr("data-lazy").removeClass("slick-loading").addClass("slick-lazyload-error"),l.$slider.trigger("lazyLoadError",[l,e,t]),l.progressiveLazyLoad())},n.src=t):l.$slider.trigger("allImagesLoaded",[l])},l.prototype.refresh=function(i){var e,t=this,o=t.slideCount-t.options.slidesToShow;!t.options.infinite&&t.currentSlide>o&&(t.currentSlide=o),t.slideCount<=t.options.slidesToShow&&(t.currentSlide=0),e=t.currentSlide,t.destroy(!0),d.extend(t,t.initials,{currentSlide:e}),t.init(),i||t.changeSlide({data:{message:"index",index:e}},!1)},l.prototype.registerBreakpoints=function(){var i,e,t,o=this,s=o.options.responsive||null;if("array"===d.type(s)&&s.length){for(i in o.respondTo=o.options.respondTo||"window",s)if(t=o.breakpoints.length-1,s.hasOwnProperty(i)){for(e=s[i].breakpoint;0<=t;)o.breakpoints[t]&&o.breakpoints[t]===e&&o.breakpoints.splice(t,1),t--;o.breakpoints.push(e),o.breakpointSettings[e]=s[i].settings}o.breakpoints.sort(function(i,e){return o.options.mobileFirst?i-e:e-i})}},l.prototype.reinit=function(){var i=this;i.$slides=i.$slideTrack.children(i.options.slide).addClass("slick-slide"),i.slideCount=i.$slides.length,i.currentSlide>=i.slideCount&&0!==i.currentSlide&&(i.currentSlide=i.currentSlide-i.options.slidesToScroll),i.slideCount<=i.options.slidesToShow&&(i.currentSlide=0),i.registerBreakpoints(),i.setProps(),i.setupInfinite(),i.buildArrows(),i.updateArrows(),i.initArrowEvents(),i.buildDots(),i.updateDots(),i.initDotEvents(),i.cleanUpSlideEvents(),i.initSlideEvents(),i.checkResponsive(!1,!0),i.setSlideClasses("number"==typeof i.currentSlide?i.currentSlide:0),i.setPosition(),i.focusHandler(),i.paused=!i.options.autoplay,i.autoPlay(),i.$slider.trigger("reInit",[i])},l.prototype.resize=function(){var i=this;d(window).width()!==i.windowWidth&&(clearTimeout(i.windowDelay),i.windowDelay=window.setTimeout(function(){i.windowWidth=d(window).width(),i.checkResponsive(),i.unslicked||i.setPosition()},50))},l.prototype.removeSlide=l.prototype.slickRemove=function(i,e,t){var o=this;if(i="boolean"==typeof i?!0===(e=i)?0:o.slideCount-1:!0===e?--i:i,o.slideCount<1||i<0||i>o.slideCount-1)return!1;o.unload(),!0===t?o.$slideTrack.children().remove():o.$slideTrack.children(this.options.slide).eq(i).remove(),o.$slides=o.$slideTrack.children(this.options.slide),o.$slideTrack.children(this.options.slide).detach(),o.$slideTrack.append(o.$slides),o.$slidesCache=o.$slides,o.reinit()},l.prototype.setCSS=function(i){var e,t,o=this,s={};!0===o.options.rtl&&(i=-i),e="left"==o.positionProp?Math.ceil(i)+"px":"0px",t="top"==o.positionProp?Math.ceil(i)+"px":"0px",s[o.positionProp]=i,!1===o.transformsEnabled||(!(s={})===o.cssTransitions?s[o.animType]="translate("+e+", "+t+")":s[o.animType]="translate3d("+e+", "+t+", 0px)"),o.$slideTrack.css(s)},l.prototype.setDimensions=function(){var i=this;!1===i.options.vertical?!0===i.options.centerMode&&i.$list.css({padding:"0px "+i.options.centerPadding}):(i.$list.height(i.$slides.first().outerHeight(!0)*i.options.slidesToShow),!0===i.options.centerMode&&i.$list.css({padding:i.options.centerPadding+" 0px"})),i.listWidth=i.$list.width(),i.listHeight=i.$list.height(),!1===i.options.vertical&&!1===i.options.variableWidth?(i.slideWidth=Math.ceil(i.listWidth/i.options.slidesToShow),i.$slideTrack.width(Math.ceil(i.slideWidth*i.$slideTrack.children(".slick-slide").length))):!0===i.options.variableWidth?i.$slideTrack.width(5e3*i.slideCount):(i.slideWidth=Math.ceil(i.listWidth),i.$slideTrack.height(Math.ceil(i.$slides.first().outerHeight(!0)*i.$slideTrack.children(".slick-slide").length)));var e=i.$slides.first().outerWidth(!0)-i.$slides.first().width();!1===i.options.variableWidth&&i.$slideTrack.children(".slick-slide").width(i.slideWidth-e)},l.prototype.setFade=function(){var t,o=this;o.$slides.each(function(i,e){t=o.slideWidth*i*-1,!0===o.options.rtl?d(e).css({position:"relative",right:t,top:0,zIndex:o.options.zIndex-2,opacity:0}):d(e).css({position:"relative",left:t,top:0,zIndex:o.options.zIndex-2,opacity:0})}),o.$slides.eq(o.currentSlide).css({zIndex:o.options.zIndex-1,opacity:1})},l.prototype.setHeight=function(){var i,e=this;1===e.options.slidesToShow&&!0===e.options.adaptiveHeight&&!1===e.options.vertical&&(i=e.$slides.eq(e.currentSlide).outerHeight(!0),e.$list.css("height",i))},l.prototype.setOption=l.prototype.slickSetOption=function(){var i,e,t,o,s,n=this,l=!1;if("object"===d.type(arguments[0])?(t=arguments[0],l=arguments[1],s="multiple"):"string"===d.type(arguments[0])&&(o=arguments[1],l=arguments[2],"responsive"===(t=arguments[0])&&"array"===d.type(arguments[1])?s="responsive":void 0!==arguments[1]&&(s="single")),"single"===s)n.options[t]=o;else if("multiple"===s)d.each(t,function(i,e){n.options[i]=e});else if("responsive"===s)for(e in o)if("array"!==d.type(n.options.responsive))n.options.responsive=[o[e]];else{for(i=n.options.responsive.length-1;0<=i;)n.options.responsive[i].breakpoint===o[e].breakpoint&&n.options.responsive.splice(i,1),i--;n.options.responsive.push(o[e])}l&&(n.unload(),n.reinit())},l.prototype.setPosition=function(){var i=this;i.setDimensions(),i.setHeight(),!1===i.options.fade?i.setCSS(i.getLeft(i.currentSlide)):i.setFade(),i.$slider.trigger("setPosition",[i])},l.prototype.setProps=function(){var i=this,e=document.body.style;i.positionProp=!0===i.options.vertical?"top":"left","top"===i.positionProp?i.$slider.addClass("slick-vertical"):i.$slider.removeClass("slick-vertical"),void 0===e.WebkitTransition&&void 0===e.MozTransition&&void 0===e.msTransition||!0===i.options.useCSS&&(i.cssTransitions=!0),i.options.fade&&("number"==typeof i.options.zIndex?i.options.zIndex<3&&(i.options.zIndex=3):i.options.zIndex=i.defaults.zIndex),void 0!==e.OTransform&&(i.animType="OTransform",i.transformType="-o-transform",i.transitionType="OTransition",void 0===e.perspectiveProperty&&void 0===e.webkitPerspective&&(i.animType=!1)),void 0!==e.MozTransform&&(i.animType="MozTransform",i.transformType="-moz-transform",i.transitionType="MozTransition",void 0===e.perspectiveProperty&&void 0===e.MozPerspective&&(i.animType=!1)),void 0!==e.webkitTransform&&(i.animType="webkitTransform",i.transformType="-webkit-transform",i.transitionType="webkitTransition",void 0===e.perspectiveProperty&&void 0===e.webkitPerspective&&(i.animType=!1)),void 0!==e.msTransform&&(i.animType="msTransform",i.transformType="-ms-transform",i.transitionType="msTransition",void 0===e.msTransform&&(i.animType=!1)),void 0!==e.transform&&!1!==i.animType&&(i.animType="transform",i.transformType="transform",i.transitionType="transition"),i.transformsEnabled=i.options.useTransform&&null!==i.animType&&!1!==i.animType},l.prototype.setSlideClasses=function(i){var e,t,o,s,n=this,l=n.$slider.find(".slick-slide").removeClass("slick-active slick-center slick-current").attr("aria-hidden","true").attr("aria-label",function(){return d(this).attr("aria-label").replace(" (centered)","")});n.$slides.eq(i).addClass("slick-current"),!0===n.options.centerMode?(o=n.options.slidesToShow%2==0?1:0,s=Math.floor(n.options.slidesToShow/2),!0===n.options.infinite&&(s<=i&&i<=n.slideCount-1-s?n.$slides.slice(i-s+o,i+s+1).addClass("slick-active").removeAttr("aria-hidden"):(e=n.options.slidesToShow+i,l.slice(e-s+1+o,e+s+2).addClass("slick-active").removeAttr("aria-hidden")),0===i?l.eq(n.options.slidesToShow+n.slideCount+1).addClass("slick-center").attr("aria-label",function(){return d(this).attr("aria-label")+" (centered)"}):i===n.slideCount-1&&l.eq(n.options.slidesToShow).addClass("slick-center").attr("aria-label",function(){return d(this).attr("aria-label")+" (centered)"})),n.$slides.eq(i).addClass("slick-center").attr("aria-label",function(){return d(this).attr("aria-label")+" (centered)"})):0<=i&&i<=n.slideCount-n.options.slidesToShow?n.$slides.slice(i,i+n.options.slidesToShow).addClass("slick-active").removeAttr("aria-hidden"):l.length<=n.options.slidesToShow?l.addClass("slick-active").removeAttr("aria-hidden"):(t=n.slideCount%n.options.slidesToShow,e=!0===n.options.infinite?n.options.slidesToShow+i:i,n.options.slidesToShow==n.options.slidesToScroll&&n.slideCount-i<n.options.slidesToShow?l.slice(e-(n.options.slidesToShow-t),e+t).addClass("slick-active").removeAttr("aria-hidden"):l.slice(e,e+n.options.slidesToShow).addClass("slick-active").removeAttr("aria-hidden")),"ondemand"!==n.options.lazyLoad&&"anticipated"!==n.options.lazyLoad||n.lazyLoad()},l.prototype.setupInfinite=function(){var i,e,t,o=this;if(!0===o.options.fade&&(o.options.centerMode=!1),!0===o.options.infinite&&!1===o.options.fade&&(e=null,o.slideCount>o.options.slidesToShow)){for(t=!0===o.options.centerMode?o.options.slidesToShow+1:o.options.slidesToShow,i=o.slideCount;i>o.slideCount-t;--i)e=i-1,d(o.$slides[e]).clone(!0).attr("id","").attr("data-slick-index",e-o.slideCount).prependTo(o.$slideTrack).addClass("slick-cloned");for(i=0;i<t+o.slideCount;i+=1)e=i,d(o.$slides[e]).clone(!0).attr("id","").attr("data-slick-index",e+o.slideCount).appendTo(o.$slideTrack).addClass("slick-cloned");o.$slideTrack.find(".slick-cloned").find("[id]").each(function(){d(this).attr("id","")})}},l.prototype.interrupt=function(i){i||this.autoPlay(),this.interrupted=i},l.prototype.selectHandler=function(i){var e=d(i.target).is(".slick-slide")?d(i.target):d(i.target).parents(".slick-slide"),t=(t=parseInt(e.attr("data-slick-index")))||0;this.slideCount<=this.options.slidesToShow?this.slideHandler(t,!1,!0):this.slideHandler(t)},l.prototype.slideHandler=function(i,e,t){var o,s,n,l,r,a,d=this;if(e=e||!1,!(!0===d.animating&&!0===d.options.waitForAnimate||!0===d.options.fade&&d.currentSlide===i))if(!1===e&&d.asNavFor(i),o=i,r=d.getLeft(o),l=d.getLeft(d.currentSlide),d.currentLeft=null===d.swipeLeft?l:d.swipeLeft,!1===d.options.infinite&&!1===d.options.centerMode&&(i<0||i>d.getDotCount()*d.options.slidesToScroll))!1===d.options.fade&&(o=d.currentSlide,!0!==t&&d.slideCount>d.options.slidesToShow?d.animateSlide(l,function(){d.postSlide(o)}):d.postSlide(o));else if(!1===d.options.infinite&&!0===d.options.centerMode&&(i<0||i>d.slideCount-d.options.slidesToScroll))!1===d.options.fade&&(o=d.currentSlide,!0!==t&&d.slideCount>d.options.slidesToShow?d.animateSlide(l,function(){d.postSlide(o)}):d.postSlide(o));else{if(d.options.autoplay&&clearInterval(d.autoPlayTimer),s=o<0?d.slideCount%d.options.slidesToScroll!=0?d.slideCount-d.slideCount%d.options.slidesToScroll:d.slideCount+o:o>=d.slideCount?d.slideCount%d.options.slidesToScroll!=0?0:o-d.slideCount:o,d.animating=!0,d.$slider.trigger("beforeChange",[d,d.currentSlide,s]),n=d.currentSlide,d.currentSlide=s,d.setSlideClasses(d.currentSlide),d.options.asNavFor&&(a=(a=d.getNavTarget()).slick("getSlick")).slideCount<=a.options.slidesToShow&&a.setSlideClasses(d.currentSlide),d.updateDots(),d.updateArrows(),!0===d.options.fade)return!0!==t?(d.fadeSlideOut(n),d.fadeSlide(s,function(){d.postSlide(s)})):d.postSlide(s),void d.animateHeight();!0!==t&&d.slideCount>d.options.slidesToShow?d.animateSlide(r,function(){d.postSlide(s)}):d.postSlide(s)}},l.prototype.startLoad=function(){var i=this;!0===i.options.arrows&&i.slideCount>i.options.slidesToShow&&(i.$prevArrow.hide(),i.$nextArrow.hide()),!0===i.options.dots&&i.slideCount>i.options.slidesToShow&&i.$dots.hide(),i.$slider.addClass("slick-loading")},l.prototype.swipeDirection=function(){var i=this,e=i.touchObject.startX-i.touchObject.curX,t=i.touchObject.startY-i.touchObject.curY,o=Math.atan2(t,e),s=Math.round(180*o/Math.PI);return s<0&&(s=360-Math.abs(s)),s<=45&&0<=s||s<=360&&315<=s?!1===i.options.rtl?"left":"right":135<=s&&s<=225?!1===i.options.rtl?"right":"left":!0===i.options.verticalSwiping?35<=s&&s<=135?"down":"up":"vertical"},l.prototype.swipeEnd=function(i){var e,t,o=this;if(o.dragging=!1,o.swiping=!1,o.scrolling)return o.scrolling=!1;if(o.interrupted=!1,o.shouldClick=!(10<o.touchObject.swipeLength),void 0===o.touchObject.curX)return!1;if(!0===o.touchObject.edgeHit&&o.$slider.trigger("edge",[o,o.swipeDirection()]),o.touchObject.swipeLength>=o.touchObject.minSwipe){switch(t=o.swipeDirection()){case"left":case"down":e=o.options.swipeToSlide?o.checkNavigable(o.currentSlide+o.getSlideCount()):o.currentSlide+o.getSlideCount(),o.currentDirection=0;break;case"right":case"up":e=o.options.swipeToSlide?o.checkNavigable(o.currentSlide-o.getSlideCount()):o.currentSlide-o.getSlideCount(),o.currentDirection=1}"vertical"!=t&&(o.slideHandler(e),o.touchObject={},o.$slider.trigger("swipe",[o,t]))}else o.touchObject.startX!==o.touchObject.curX&&(o.slideHandler(o.currentSlide),o.touchObject={})},l.prototype.swipeHandler=function(i){var e=this;if(!(!1===e.options.swipe||"ontouchend"in document&&!1===e.options.swipe||!1===e.options.draggable&&-1!==i.type.indexOf("mouse")))switch(e.touchObject.fingerCount=i.originalEvent&&void 0!==i.originalEvent.touches?i.originalEvent.touches.length:1,e.touchObject.minSwipe=e.listWidth/e.options.touchThreshold,!0===e.options.verticalSwiping&&(e.touchObject.minSwipe=e.listHeight/e.options.touchThreshold),i.data.action){case"start":e.swipeStart(i);break;case"move":e.swipeMove(i);break;case"end":e.swipeEnd(i)}},l.prototype.swipeMove=function(i){var e,t,o,s,n,l=this,r=void 0!==i.originalEvent?i.originalEvent.touches:null;return!(!l.dragging||l.scrolling||r&&1!==r.length)&&(e=l.getLeft(l.currentSlide),l.touchObject.curX=void 0!==r?r[0].pageX:i.clientX,l.touchObject.curY=void 0!==r?r[0].pageY:i.clientY,l.touchObject.swipeLength=Math.round(Math.sqrt(Math.pow(l.touchObject.curX-l.touchObject.startX,2))),n=Math.round(Math.sqrt(Math.pow(l.touchObject.curY-l.touchObject.startY,2))),!l.options.verticalSwiping&&!l.swiping&&4<n?!(l.scrolling=!0):(!0===l.options.verticalSwiping&&(l.touchObject.swipeLength=n),t=l.swipeDirection(),void 0!==i.originalEvent&&4<l.touchObject.swipeLength&&(l.swiping=!0,i.preventDefault()),s=(!1===l.options.rtl?1:-1)*(l.touchObject.curX>l.touchObject.startX?1:-1),!0===l.options.verticalSwiping&&(s=l.touchObject.curY>l.touchObject.startY?1:-1),o=l.touchObject.swipeLength,(l.touchObject.edgeHit=!1)===l.options.infinite&&(0===l.currentSlide&&"right"===t||l.currentSlide>=l.getDotCount()&&"left"===t)&&(o=l.touchObject.swipeLength*l.options.edgeFriction,l.touchObject.edgeHit=!0),!1===l.options.vertical?l.swipeLeft=e+o*s:l.swipeLeft=e+o*(l.$list.height()/l.listWidth)*s,!0===l.options.verticalSwiping&&(l.swipeLeft=e+o*s),!0!==l.options.fade&&!1!==l.options.touchMove&&(!0===l.animating?(l.swipeLeft=null,!1):void l.setCSS(l.swipeLeft))))},l.prototype.swipeStart=function(i){var e,t=this;if(t.interrupted=!0,1!==t.touchObject.fingerCount||t.slideCount<=t.options.slidesToShow)return!(t.touchObject={});void 0!==i.originalEvent&&void 0!==i.originalEvent.touches&&(e=i.originalEvent.touches[0]),t.touchObject.startX=t.touchObject.curX=void 0!==e?e.pageX:i.clientX,t.touchObject.startY=t.touchObject.curY=void 0!==e?e.pageY:i.clientY,t.dragging=!0},l.prototype.unfilterSlides=l.prototype.slickUnfilter=function(){var i=this;null!==i.$slidesCache&&(i.unload(),i.$slideTrack.children(this.options.slide).detach(),i.$slidesCache.appendTo(i.$slideTrack),i.reinit())},l.prototype.unload=function(){var i=this;d(".slick-cloned",i.$slider).remove(),i.$dots&&i.$dots.remove(),i.$prevArrow&&i.htmlExpr.test(i.options.prevArrow)&&i.$prevArrow.remove(),i.$nextArrow&&i.htmlExpr.test(i.options.nextArrow)&&i.$nextArrow.remove(),i.$slides.removeClass("slick-slide slick-active slick-visible slick-current").attr("aria-hidden","true").css("width","")},l.prototype.unslick=function(i){this.$slider.trigger("unslick",[this,i]),this.destroy()},l.prototype.updateArrows=function(){var i=this;Math.floor(i.options.slidesToShow/2);!0===i.options.arrows&&i.slideCount>i.options.slidesToShow&&!i.options.infinite&&(i.$prevArrow.removeClass("slick-disabled").prop("disabled",!1),i.$nextArrow.removeClass("slick-disabled").prop("disabled",!1),0===i.currentSlide?(i.$prevArrow.addClass("slick-disabled").prop("disabled",!0),i.$nextArrow.removeClass("slick-disabled").prop("disabled",!1)):(i.currentSlide>=i.slideCount-i.options.slidesToShow&&!1===i.options.centerMode||i.currentSlide>=i.slideCount-1&&!0===i.options.centerMode)&&(i.$nextArrow.addClass("slick-disabled").prop("disabled",!0),i.$prevArrow.removeClass("slick-disabled").prop("disabled",!1)))},l.prototype.updateDots=function(){var i=this;null!==i.$dots&&(i.$dots.find("li").removeClass("slick-active").find("button").removeAttr("aria-current").end().end(),i.$dots.find("li").eq(Math.floor(i.currentSlide/i.options.slidesToScroll)).addClass("slick-active").find("button").attr("aria-current",!0).end().end())},l.prototype.updateSlideVisibility=function(){this.$slideTrack.find(".slick-slide").attr("aria-hidden","true").find("a, input, button, select").attr("tabindex","-1"),this.$slideTrack.find(".slick-active").removeAttr("aria-hidden").find("a, input, button, select").removeAttr("tabindex")},l.prototype.visibility=function(){this.options.autoplay&&(document[this.hidden]?this.interrupted=!0:this.interrupted=!1)},d.fn.slick=function(){for(var i,e=this,t=arguments[0],o=Array.prototype.slice.call(arguments,1),s=e.length,n=0;n<s;n++)if("object"==typeof t||void 0===t?e[n].slick=new l(e[n],t):i=e[n].slick[t].apply(e[n].slick,o),void 0!==i)return i;return e}});;
/**
 * @file
 * Media paragraph Fancy slider js with slick carousel
 */

(function ($, Drupal, Leica, once) {
  Drupal.behaviors.leicaFancySlider = {
    attach(context) {
      const fancySlider = once('fancy-slider', '.fancy-slider .inner-wrapper', context);

      function init(el) {
        $(el).on('init', function (event, slick) {
          const current = $(slick.$slides[slick.currentSlide]);
          const next = current.next();

          if (!current.closest('.fancy-slider').hasClass('fancy-slider--two-images')) {
            const prev = current.prev();
            prev.addClass('slick-sprev');
            slick.$prev = prev;

            // force prev image load
            const $src = $(el).find('.b-lazy:not(.b-loaded)');
            if ($src.length) {
              // Enforces lazyload ahead to smoothen the UX.
              Drupal.blazy.init.load($src);
            }
          }

          next.addClass('slick-snext');
          slick.$next = next;
          current.removeClass('slick-snext').removeClass('slick-sprev');
        }).on('beforeChange', function (event, slick, currentSlide, nextSlide) {
          const current = $(slick.$slides[nextSlide]);
          const next = current.next();

          if (!current.closest('.fancy-slider').hasClass('fancy-slider--two-images')) {
            const prev = current.prev();
            slick.$prev.removeClass('slick-sprev');
            prev.addClass('slick-sprev');
            slick.$prev = prev;
          }

          slick.$next.removeClass('slick-snext');
          next.addClass('slick-snext');
          slick.$next = next;
          current.removeClass('slick-next').removeClass('slick-sprev');

          if (current.closest('.fancy-slider').find('.blazy').length > 0) {
            // Trigger blazy lazy loading of images.
            Drupal.blazy.init.revalidate();
          }
          // handle videos pause
          Leica.postToCurrentSlickVideo(slick, 'pause');
        });

        $(el).once().slick({
          speed: 1000,
          arrows: true,
          dots: true,
          focusOnSelect: true,
          infinite: true,
          centerMode: true,
          slidesPerRow: 1,
          slidesToShow: 1,
          slidesToScroll: 1,
          centerPadding: '0',
          swipe: true,
          customPaging(slider, i) {
            return `<button type="button">${Drupal.t('Go to slide')} ${i}</button>`;
          },
          responsive: [
            {
              breakpoint: 1200,
              settings: {
                arrows: false,
              },
            },
          ],
        });
      }

      fancySlider.forEach(init);
    },
  };
}(jQuery, Drupal, window.Leica, once));
;
'use strict';

(function (Drupal) {
  Drupal.behaviors.oembedLazyload = {
    attach: function attach(context) {
      var video_embeds = context.querySelectorAll('.oembed-lazyload[data-strategy="onclick"]');
      for(let i = 0; i < video_embeds.length; ++i) {
        const video_embed = video_embeds[i];
        const button = video_embed.querySelector('.oembed-lazyload__button');

        const click = function() {
          var iframe = video_embed.querySelector('.oembed-lazyload__iframe');

          iframe.addEventListener('load', function() {
            // This is a cheap hack to ensure the user doesn't see a flash as the
            // iframe and placeholder are swapped out.  Setting the opacity to a
            // value < 1 will cause the iframe to have its own stacking context.
            // This effectively means that the iframe will stack on top of the
            // button element.
            //
            // @see https://www.w3.org/TR/css-color-3/#transparency
            //
            // Important: I am assuming there's an 8 bit alpha channel!  I cannot
            // find any white-paper specification that enforces this, but it does
            // seem like a logical conclusion, as the RGB channels are 8 bit.
            iframe.style.opacity = (1 - (1 / 256));
            iframe.classList.remove('oembed-lazyload__iframe--hidden');

            // There's a 200ms transition on opacity.  At the end, we can be sure
            // that the iframe has rendered its first frame with its new stacking
            // order.  We can now detach the button safely without a 'flash'.
            setTimeout(function() {
              const button = iframe.parentNode.querySelector('.oembed-lazyload__button');
              button.classList.add('oembed-lazyload__button--hidden');

              // Restore the original full opacity as well.
              iframe.style.opacity = 1;
            }, 200);
          });

          var src = iframe.getAttribute('data-src');
          iframe.removeAttribute('data-src');
          iframe.setAttribute('src', src);
          button.classList.add('oembed-lazyload__button--loading');
          button.removeEventListener('click', click);
          return false;
        };

        button.addEventListener('click', click);
      }
    }
  };
})(Drupal);
;
/*
* Anchor links handling scroller.
*/

(function (Drupal, $) {
  const target = window.location.hash.replace('#', '');

  // delete hash so the page won't scroll to it
  window.location.hash = '';

  $(window).on('load', function () {
    if (target) {
      window.location.hash = target;

      $('html, body').animate({
        scrollTop: $(`#${target}`).offset().top - 40,
      }, 700);
    }
  });
}(Drupal, jQuery));
;
/*
* Hero image parallax
*/

// Function for blur effect on the text
(function () {
  const blurProperty = gsap.utils.checkPrefix('filter');
  const blurExp = /blur\((.+)?px\)/;
  const getBlurMatch = (target) => (gsap.getProperty(target, blurProperty) || '').match(blurExp) || [];

  gsap.registerPlugin({
    name: 'blur',
    get(target) {
      return +(getBlurMatch(target)[1]) || 0;
    },
    init(target, endValue) {
      const data = this;
      let filter = gsap.getProperty(target, blurProperty);
      const endBlur = `blur(${endValue}px)`;
      const match = getBlurMatch(target)[0];
      let index;
      if (filter === 'none') {
        filter = '';
      }
      if (match) {
        index = filter.indexOf(match);
        endValue = filter.substr(0, index) + endBlur + filter.substr(index + match.length);
      }
      else {
        endValue = filter + endBlur;
        filter += filter ? 'blur(0px)' : 'blur(0px)';
      }
      data.target = target;
      data.interp = gsap.utils.interpolate(filter, endValue);
    },
    render(progress, data) {
      data.target.style[blurProperty] = data.interp(progress);
    },
  });
}());

gsap.registerPlugin(ScrollTrigger);

const heroParallaxTriggers = document.querySelectorAll('.paragraph--type--hero-image.paragraph--view-mode--parallax');

function addHeroTimeline(heroParagraph) {
  const textContainer = heroParagraph.querySelector('.parallax--content-wrapper');
  const overlay = heroParagraph.querySelector('.parallax--overlay');
  let topPossition = 'top 0';

  if (heroParagraph.parentNode.parentNode.classList.contains('node--type-leica-story')) {
    const paragraphSiblings = heroParagraph.parentNode.children;
    const paragraphIndex = Array.prototype.indexOf.call(paragraphSiblings, heroParagraph);
    topPossition = paragraphIndex > 0 ? 'top-=20% 0' : 'top 0';
  }

  gsap.defaults({ ease: 'none', duration: 1 });

  gsap.timeline({
    scrollTrigger: {
      trigger: heroParagraph,
      start: topPossition,
      end: '+=100%',
      scrub: 2.5,
      pin: true,
      pinReparent: true,
      toggleActions: 'restart none none reverse',
      fastScrollEnd: true,
      preventOverlaps: true,
      anticipatePin: 2,
    },
  })
    .to(textContainer, {
      y: `-${textContainer.offsetHeight}`,
      opacity: 0,
    }, '<')
    .to(textContainer, {
      blur: 2, // custom defined filter
      ease: 'none',
    }, '<')
    .to(overlay, {
      opacity: 0,
    }, '<');
}

heroParallaxTriggers.forEach(addHeroTimeline);
;
/**
 * @file
 * Behavior of the Account navigation menu that registers
 */

window.dataLayer = window.dataLayer || [];

(function ($, Drupal, once) {
  Drupal.behaviors.leicaAccountNavigationDataLayer = {

    attach(context) {
      const onlineStoreDataLayer = once('leica-account-navigation-datalayer', '.block-menu.menu--account .online-store-datalayer-event[href]', context);

      function init(el) {
        $(el).click(function () {
          const url = $(this).attr('href');
          window.dataLayer.push({
            event: 'onlineStore',
            onlineStore: {
              category: 'online store',
              action: 'topnavigation',
              label: url,
            },
          });
        });
      }

      onlineStoreDataLayer.forEach(init);
    },
  };
}(jQuery, Drupal, once));
;
/**
 * @file
 * Mobile navigation js
 */

(function ($, Drupal, once) {
  Drupal.behaviors.leicaMobileNavigation = {
    attach(context) {
      const breakpoint = window.matchMedia('(max-width:1439px)');
      const $header = $('header');
      let previousTarget = null;

      function initMobile(el) {
        $(el).next('.menu-level-0').find('.menu-item--expanded').each(function () {
          $(this).css({
            left: '',
            right: '',
          });
        });

        $(el).click(function () {
          const $this = $(this);

          $('body').toggleClass('body-overflow');
          $('.region-instant-news').toggleClass('visually-hidden');
          $this.toggleClass('active');
          $this.closest('.menu--main').find('.menu-level-0').toggleClass('active');
          $header.toggleClass('mobile-menu-opened');
        });
      }

      function initMobileForwardLevel(el) {
        $(el).click(function (e) {
          e.preventDefault();

          const $this = $(this);
          const $item = $(this).closest('.menu-item');
          const $currentMenuContainer = $this.closest('.submenu-container');

          $currentMenuContainer.find('> .back').hide();
          $currentMenuContainer.addClass('previous-menu').closest('.menu').addClass('previous-parent-menu');
          $item.addClass('submenu-active');
          $item.parent().addClass('previous-parent-menu');
          $this.parent().find(' > .submenu-container').addClass('active');

          gsap.to($this.parent().parent(), 1, {
            left: '-100%',
            ease: Expo.easeOut,
          });

          gsap.to($this.parent().find(' > .submenu-container'), 1, {
            width: '100%',
            ease: Expo.easeOut,
          });
        });
      }

      function initMobileBackLevel(el) {
        $(el).click(function (e) {
          e.preventDefault();

          const $this = $(this);
          const $previousMenuContainer = $this.closest('.menu').closest('.submenu-container');
          const $previousParentMenu = $this.closest('.previous-parent-menu');

          $previousMenuContainer.find('> .back').show();
          $previousMenuContainer.removeClass('previous-menu');
          $this.closest('.menu-item').removeClass('submenu-active');
          $this.closest('.submenu-container').removeClass('active');

          if ($this.closest('.menu').hasClass('menu-level-0')) {
            $this.closest('.menu').removeClass('previous-parent-menu');
          }

          gsap.to($this.closest('.submenu-container'), 1, {
            width: '0',
            ease: Expo.easeOut,
          });

          gsap.to($previousParentMenu, 1, {
            left: '0%',
            ease: Expo.easeOut,
          });

          setTimeout(function () {
            $previousParentMenu.removeClass('previous-parent-menu');
          }, 500);
        });
      }

      function resetActiveState($this) {
        const secondLevelHolder = $this.find('.level-2-wrapper');

        $this.data('timeout', setTimeout($.proxy(function () {
          $this.removeClass('active');
          $this.find('> .submenu-container').removeClass('active');
          $this.closest('.region-header').removeClass('desktop-submenu-opened');
          $('.menu-level-1 > .menu-item:not(.menu--desktop-sub-active-by-default)').removeClass('active');
          secondLevelHolder.hide();

          if ($this.find('.menu--desktop-sub-active-by-default').length > 0) {
            $this.find('.menu--desktop-sub-active-by-default').first().trigger('click');
          }
        }, this), 300));
      }

      function triggerActiveState($this, regionState) {
        const timeout = $this.data('timeout');

        if (timeout) {
          clearTimeout(timeout);
        }

        $this.data('timeout', setTimeout($.proxy(function () {
          $this.addClass('active');
          $this.find('> .submenu-container').addClass('active');

          if (regionState) {
            $this.closest('.region-header').addClass('desktop-submenu-opened');
          }
          else {
            $this.closest('.region-header').removeClass('desktop-submenu-opened');
          }

          if ($this.find('.menu--desktop-sub-active-by-default').length > 0 &&
            !$this.find('.menu--desktop-sub-active-by-default').hasClass('active')) {
            $this.find('.menu--desktop-sub-active-by-default').first().trigger('click');
          }
        }, this), 150));
      }

      function setPreselectedSubnavItem(el) {
        $(el).on('mouseenter', function () {
          const $this = $(this);
          triggerActiveState($this, true);
        }).on('keypress', function (e) {
          const $this = $(this);

          if ($this.find('.forward .menu-item').is(':focus') && e.which === 13) {
            triggerActiveState($this, true);
          }
        }).on('mouseleave', function () {
          const $this = $(this);
          resetActiveState($this);
        });
      }

      function closeDesktopSubmenu(button) {
        const $currentActiveItem = button.closest('.menu-level-0').find('.active');
        const secondLevelHolder = button.closest('.menu-level-0').find('.level-2-wrapper');

        $currentActiveItem.removeClass('active');
        $currentActiveItem.find('> .submenu-container').removeClass('active');
        $currentActiveItem.closest('.region-header').removeClass('desktop-submenu-opened');
        $('.menu-level-1 > .menu-item:not(.menu--desktop-sub-active-by-default)').removeClass('active');
        $('.forward').attr('aria-expanded', 'false');
        secondLevelHolder.hide();

        if ($currentActiveItem.find('.menu--desktop-sub-active-by-default').length > 0) {
          $currentActiveItem.find('.menu--desktop-sub-active-by-default').first().trigger('click');
        }
      }

      function initCloseDesktopSubmenu(el) {
        $(el).on('click', function () {
          closeDesktopSubmenu($(this));
        });

        $(el).on('keypress', function (e) {
          if (e.which === 13) {
            closeDesktopSubmenu($(this));
          }
        });
      }

      function initDesktopForwardLevel(el) {
        $(el).click(function () {
          const $this = $(this);
          const secondLevelHolder = $this.next().find('.level-2-wrapper');
          const clicks = $this.data('clicks');

          $this.parent().siblings().find('.submenu-container').hide();
          $this.next().show();
          $this.attr('aria-expanded', 'true');

          // check if clicked twice and if its on the same element
          if (this === previousTarget && clicks) {
            $this.parent().removeClass('active');
            secondLevelHolder.hide();
            $this.attr('aria-expanded', 'false');
          }
          else {
            secondLevelHolder.show();
            $this.parent().addClass('active').siblings().removeClass('active');
          }

          previousTarget = this;
          $this.data('clicks', !clicks);
          return false;
        });
      }

      function mainNavigation() {
        // mobile menu
        if (breakpoint.matches) {
          const mobileMenuTrigger = once('mobile-menu-trigger', '.menu-trigger-mobile', context);

          mobileMenuTrigger.forEach(initMobile);

          const nextMobileLevelButton = once('next-mobile-level-button', '.menu-item--expanded .forward', context);

          nextMobileLevelButton.forEach(initMobileForwardLevel);

          const prevMobileLevelButton = once('prev-level-button', '.menu-item--expanded .back', context);

          prevMobileLevelButton.forEach(initMobileBackLevel);
        }
        else {
          // reset all mobile classes
          $('body').removeClass('body-overflow');
          $header.removeClass('mobile-menu-opened');
          $('.menu-trigger-mobile, .menu--main .menu-level-0').removeClass('active');
          $('.menu--main').find('.menu-level-0 > .menu-item').attr('style', '').removeClass('active');
          $('.menu-item').removeClass('submenu-active');
          $('.submenu-container').removeClass('active').removeClass('previous-menu');

          // desktop behavior
          const preselectedSubnavItem = once('preselected-subnav-item', '.menu-level-0 > .menu-item--expanded:not(.menu--level-hide-from-desktop)', context);

          preselectedSubnavItem.forEach(setPreselectedSubnavItem);

          triggerActiveState($('.menu-level-0 > .menu-item--expanded:not(.menu--level-hide-from-desktop) .menu--desktop-sub-active-by-default'), false);

          // subnavigation desktop close button
          const closeSubmenuDestopButton = once('close-desktop-submenu', '.level-1-wrapper > .button-close-submenu', context);

          closeSubmenuDestopButton.forEach(initCloseDesktopSubmenu);

          $(document).keyup(function (e) {
            if ($(document).find('.submenu-container.active').length > 0) {
              const button = $(document).find('.submenu-container.active .level-1-wrapper > .button-close-submenu');

              if (e.key === 'Escape') { // escape key maps to keycode `27`
                closeDesktopSubmenu(button);
              }
            }
          });

          const nextDesktopLevelButton = once('next-desktop-level-button', '.menu-level-1 > .menu-item--expanded:not(.menu--level-hide-from-desktop) .forward', context);

          nextDesktopLevelButton.forEach(initDesktopForwardLevel);
        }

        // when current page is active
        $('.menu-item .item-wrapper a').each(function () {
          if ($(this).hasClass('is-active')) {
            $(this).closest('.item-wrapper').addClass('is-active');
          }
        });

        // hover if a
        $('.menu-item .item-wrapper').each(function () {
          if ($(this).find(' > a').length > 0) {
            $(this).addClass('hoverable');
          }
        });
      }

      mainNavigation();
      $(window).on('resize', $.debounce(50, function () {
        mainNavigation();
      }));

      gsap.registerPlugin(ScrollTrigger);

      ScrollTrigger.create({
        trigger: '.main-content-wrapper',
        start: 'top 0',
        end: 99999,
        toggleClass: { className: 'sticky', targets: 'header' },
      });
    },
  };
}(jQuery, Drupal, once));
;
/**
 * @file
 * Behavior of the main navigation menu (trace clicks in dataLayer)
 */

window.dataLayer = window.dataLayer || [];

(function ($, Drupal, drupalSettings, once) {
  Drupal.behaviors.leicaMainNavigationDataLayer = {

    attach(context) {
      const mainNavigateDataLayer = once('leica-main-navigation-datalayer', '.main-navigation-item-analytics a', context);

      function init(el) {
        $(el).click(function () {
          let url = $(this).parents('li[data-default-language-alias]').data('default-language-alias') || '';

          if (url === '') {
            const currentLanguage = drupalSettings.path.currentLanguage || '';
            url = $(this).attr('href').toString().replace(`/${currentLanguage}/`, '/');
          }

          window.dataLayer.push({
            event: 'navigate',
            navigate: {
              category: 'navigate',
              action: 'topnavigation',
              label: url,
            },
          });
        });
      }

      mainNavigateDataLayer.forEach(init);
    },
  };
}(jQuery, Drupal, drupalSettings, once));
;
